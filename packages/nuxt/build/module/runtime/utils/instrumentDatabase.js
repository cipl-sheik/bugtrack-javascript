import { BUGTRACK_OP, BUGTRACK_ORIGIN, DB_QUERY_TEXT, DB_RESPONSE_RETURNED_ROWS, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { DB_QUERY } from "@bugtrack/conventions/op";
import { DB_SPAN_NAME_FALLBACK, SPAN_STATUS_ERROR, addBreadcrumb, captureException, debug, isObjectLike, startSpan } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { getSqlQueryAttributes, getSqlSpanName, sanitizeSqlQuery } from "@bugtrack/server-utils";
import { getDatabaseSpanData } from "./database-span-data.js";
// src/runtime/utils/instrumentDatabase.ts
/**
* Keeps track of prepared statements that have been patched.
*/
const patchedStatement = /* @__PURE__ */ new WeakSet();
/**
* The BugTrack origin for the database plugin.
*/
const NUXT_DATABASE_ORIGIN = "auto.db.nuxt";
/**
* Creates the Nitro database plugin setup by instrumenting the configured database instances.
*
* Called from the version-specific plugin entry points (database.server.ts / database-legacy.server.ts)
* which supply the correct `useDatabase` import for their respective Nitro version.
*/
function createDatabasePlugin(useDatabase, databaseConfig) {
	try {
		const databaseInstances = Object.keys(databaseConfig);
		debug.log("[Nitro Database Plugin]: Instrumenting databases...");
		for (const instance of databaseInstances) {
			debug.log("[Nitro Database Plugin]: Instrumenting database instance:", instance);
			instrumentDatabase(useDatabase(instance), databaseConfig[instance]);
		}
		debug.log("[Nitro Database Plugin]: Databases instrumented.");
	} catch (error) {
		if (error instanceof Error && /Cannot access 'instances'/.test(error.message)) {
			debug.log("[Nitro Database Plugin]: Database instrumentation skipped during build time.");
			return;
		}
		debug.error("[Nitro Database Plugin]: Failed to instrument database:", error);
	}
}
/**
* Instruments a database instance with BugTrack.
*/
function instrumentDatabase(db, config) {
	if (db.__bugtrack_instrumented__) {
		debug.log("[Nitro Database Plugin]: Database already instrumented. Skipping...");
		return;
	}
	const metadata = {
		[DB_SYSTEM_NAME]: db.dialect ?? config?.connector,
		...getDatabaseSpanData(config)
	};
	const dialect = db.dialect === "mysql" ? "mysql" : void 0;
	db.prepare = new Proxy(db.prepare, { apply(target, thisArg, args) {
		const [query] = args;
		let statement;
		try {
			statement = target.apply(thisArg, args);
		} catch (error) {
			startSpan(createStartSpanOptions(query, metadata, dialect), (span) => captureDatabaseError(span, error));
			flushIfServerless();
			throw error;
		}
		return instrumentPreparedStatement(statement, query, metadata, dialect);
	} });
	db.sql = new Proxy(db.sql, { apply(target, thisArg, args) {
		const [strings, ...values] = args;
		const opts = createStartSpanOptions(strings ? buildSqlTemplateQuery(strings, values) : "", metadata, dialect);
		return startSpan(opts, handleSpanStart(() => target.apply(thisArg, args), void 0, (result) => isObjectLike(result) ? result.rows : void 0));
	} });
	db.exec = new Proxy(db.exec, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(args[0], metadata, dialect), handleSpanStart(() => target.apply(thisArg, args), {
			query: args[0],
			dialect
		}));
	} });
	db.__bugtrack_instrumented__ = true;
}
/**
* Rebuilds the parameterized statement that db0 hands to the connector from the `.sql` template
* tag's arguments. Mirrors db0's own template handling: interpolated values become `?` placeholders,
* except values wrapped in `{}`, which db0 inlines into the statement (e.g. table names).
*
* @see https://github.com/unjs/db0/blob/main/src/template.ts
*/
function buildSqlTemplateQuery(strings, values) {
	let query = strings[0] || "";
	for (let i = 1; i < strings.length; i++) {
		const chunk = strings[i] ?? "";
		if (query.endsWith("{") && chunk.startsWith("}")) query = `${query.slice(0, -1)}${values[i - 1]}${chunk.slice(1)}`;
		else query += `?${chunk}`;
	}
	return query.trim();
}
/**
* Instruments a DB prepared statement with BugTrack.
*
* This is meant to be used as a top-level call, under the hood it calls `instrumentPreparedStatementQueries`
* to patch the query methods. The reason for this abstraction is to ensure that the `bind` method is also patched.
*/
function instrumentPreparedStatement(statement, query, data, dialect) {
	statement.bind = new Proxy(statement.bind, { apply(target, thisArg, args) {
		return instrumentPreparedStatementQueries(target.apply(thisArg, args), query, data, dialect);
	} });
	return instrumentPreparedStatementQueries(statement, query, data, dialect);
}
/**
* Patches the query methods of a DB prepared statement with BugTrack.
*/
function instrumentPreparedStatementQueries(statement, query, data, dialect) {
	if (patchedStatement.has(statement)) return statement;
	statement.get = new Proxy(statement.get, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(query, data, dialect), handleSpanStart(() => target.apply(thisArg, args), {
			query,
			dialect
		}));
	} });
	statement.run = new Proxy(statement.run, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(query, data, dialect), handleSpanStart(() => target.apply(thisArg, args), {
			query,
			dialect
		}));
	} });
	statement.all = new Proxy(statement.all, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(query, data, dialect), handleSpanStart(() => target.apply(thisArg, args), {
			query,
			dialect
		}, (result) => result));
	} });
	patchedStatement.add(statement);
	return statement;
}
/**
* Creates a span start callback handler. `getRows` picks the returned rows out of the result.
*/
function handleSpanStart(fn, breadcrumbOpts, getRows) {
	return async (span) => {
		try {
			const result = await fn();
			const rows = getRows?.(result);
			if (Array.isArray(rows)) span.setAttribute(DB_RESPONSE_RETURNED_ROWS, rows.length);
			if (breadcrumbOpts) createBreadcrumb(breadcrumbOpts.query, breadcrumbOpts.dialect);
			return result;
		} catch (error) {
			captureDatabaseError(span, error);
			throw error;
		} finally {
			await flushIfServerless();
		}
	};
}
function captureDatabaseError(span, error) {
	span.setStatus({
		code: SPAN_STATUS_ERROR,
		message: "internal_error"
	});
	captureException(error, { mechanism: {
		handled: false,
		type: NUXT_DATABASE_ORIGIN
	} });
}
function createBreadcrumb(query, dialect) {
	const queryText = query ? sanitizeSqlQuery(query, dialect) : void 0;
	addBreadcrumb({
		category: "query",
		message: queryText,
		data: { [DB_QUERY_TEXT]: queryText }
	});
}
/**
* Creates a start span options object.
*/
function createStartSpanOptions(query, data, dialect) {
	const attributes = {
		...getSqlQueryAttributes(query, dialect),
		[BUGTRACK_ORIGIN]: NUXT_DATABASE_ORIGIN,
		[BUGTRACK_OP]: DB_QUERY,
		...data
	};
	return {
		name: getSqlSpanName(attributes, DB_SPAN_NAME_FALLBACK),
		attributes
	};
}
export { createDatabasePlugin };
