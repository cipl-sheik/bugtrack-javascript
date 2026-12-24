import { BUGTRACK_OP, BUGTRACK_ORIGIN, CLOUDFLARE_D1_DURATION, CLOUDFLARE_D1_ROWS_READ, CLOUDFLARE_D1_ROWS_WRITTEN, DB_OPERATION_BATCH_SIZE, DB_OPERATION_NAME, DB_QUERY_SUMMARY, DB_QUERY_TEXT, DB_RESPONSE_RETURNED_ROWS, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { DB_QUERY } from "@bugtrack/conventions/op";
import { SPAN_STATUS_ERROR, addBreadcrumb, getClient, hasSpanStreamingEnabled, startSpan } from "@bugtrack/core";
import { getSqlQuerySummary, sanitizeSqlQuery } from "@bugtrack/server-utils";
import { ensureInstrumented } from "../../instrument.js";
// src/instrumentations/worker/instrumentD1.ts
const patchedStatement = /* @__PURE__ */ new WeakSet();
/**
* Patches the query methods of a Cloudflare D1 prepared statement with BugTrack.
*/
function instrumentD1PreparedStatementQueries(statement, query) {
	if (patchedStatement.has(statement)) return statement;
	const queryText = query ? sanitizeSqlQuery(query) : void 0;
	statement.first = new Proxy(statement.first, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(queryText, "first"), async () => {
			const res = await Reflect.apply(target, thisArg, args);
			createD1Breadcrumb(queryText, "first");
			return res;
		});
	} });
	statement.run = new Proxy(statement.run, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(queryText, "run"), async (span) => {
			const d1Response = await Reflect.apply(target, thisArg, args);
			applyD1ReturnObjectToSpan(span, d1Response);
			createD1Breadcrumb(queryText, "run", d1Response);
			return d1Response;
		});
	} });
	statement.all = new Proxy(statement.all, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(queryText, "all"), async (span) => {
			const d1Result = await Reflect.apply(target, thisArg, args);
			applyD1ReturnObjectToSpan(span, d1Result);
			createD1Breadcrumb(queryText, "all", d1Result);
			return d1Result;
		});
	} });
	statement.raw = new Proxy(statement.raw, { apply(target, thisArg, args) {
		return startSpan(createStartSpanOptions(queryText, "raw"), async (span) => {
			const res = await Reflect.apply(target, thisArg, args);
			span.setAttribute(DB_RESPONSE_RETURNED_ROWS, args[0]?.columnNames ? Math.max(res.length - 1, 0) : res.length);
			createD1Breadcrumb(queryText, "raw");
			return res;
		});
	} });
	patchedStatement.add(statement);
	return statement;
}
/**
* Instruments a Cloudflare D1 prepared statement with BugTrack.
*
* This is meant to be used as a top-level call, under the hood it calls `instrumentD1PreparedStatementQueries`
* to patch the query methods. The reason for this abstraction is to ensure that the `bind` method is also patched.
*/
function instrumentD1PreparedStatement(statement, query) {
	statement.bind = new Proxy(statement.bind, { apply(target, thisArg, args) {
		return instrumentD1PreparedStatementQueries(Reflect.apply(target, thisArg, args), query);
	} });
	return instrumentD1PreparedStatementQueries(statement, query);
}
/**
* Add D1Response meta information to a span.
*
* See: https://developers.cloudflare.com/d1/build-with-d1/d1-client-api/#return-object
*/
function applyD1ReturnObjectToSpan(span, d1Result) {
	if (!d1Result.success) span.setStatus({ code: SPAN_STATUS_ERROR });
	span.setAttributes(getAttributesFromD1Response(d1Result));
	if ("results" in d1Result && Array.isArray(d1Result.results)) span.setAttribute(DB_RESPONSE_RETURNED_ROWS, d1Result.results.length);
}
function getAttributesFromD1Response(d1Result) {
	return {
		[CLOUDFLARE_D1_DURATION]: d1Result.meta.duration,
		[CLOUDFLARE_D1_ROWS_READ]: d1Result.meta.rows_read,
		[CLOUDFLARE_D1_ROWS_WRITTEN]: d1Result.meta.rows_written
	};
}
/** The message is the span's query text (already sanitized) or a static label such as `D1 batch`. */
function createD1Breadcrumb(message, type, d1Result) {
	addBreadcrumb({
		category: "query",
		message,
		data: {
			...d1Result ? getAttributesFromD1Response(d1Result) : {},
			[DB_OPERATION_NAME]: type
		}
	});
}
function createStartSpanOptions(queryText, type) {
	const querySummary = queryText ? getSqlQuerySummary(queryText) : void 0;
	const client = getClient();
	return {
		name: client && hasSpanStreamingEnabled(client) ? querySummary || "cloudflare-d1" : queryText ?? "cloudflare-d1",
		attributes: {
			[BUGTRACK_OP]: DB_QUERY,
			[DB_SYSTEM_NAME]: "cloudflare-d1",
			[DB_OPERATION_NAME]: type,
			[DB_QUERY_TEXT]: queryText,
			[DB_QUERY_SUMMARY]: querySummary,
			[BUGTRACK_ORIGIN]: "auto.db.cloudflare.d1"
		}
	};
}
function instrumentPrepare(prepare) {
	return new Proxy(prepare, { apply(target, thisArg, args) {
		const [query] = args;
		return instrumentD1PreparedStatement(Reflect.apply(target, thisArg, args), query);
	} });
}
function instrumentBatch(batch) {
	return new Proxy(batch, { apply(target, thisArg, args) {
		const statements = args[0];
		const queryText = statements.map((statement) => statement.statement ?? "").filter(Boolean).map((statement) => sanitizeSqlQuery(statement)).join("\n");
		return startSpan({
			name: "D1 batch",
			attributes: {
				[BUGTRACK_OP]: DB_QUERY,
				[DB_SYSTEM_NAME]: "cloudflare-d1",
				[DB_OPERATION_NAME]: "batch",
				[DB_QUERY_TEXT]: queryText || void 0,
				[DB_OPERATION_BATCH_SIZE]: statements.length,
				[BUGTRACK_ORIGIN]: "auto.db.cloudflare.d1"
			}
		}, async (span) => {
			const res = await Reflect.apply(target, thisArg, args);
			let returnedRows = 0;
			for (const result of res) if (Array.isArray(result.results)) returnedRows += result.results.length;
			span.setAttribute(DB_RESPONSE_RETURNED_ROWS, returnedRows);
			createD1Breadcrumb("D1 batch", "batch");
			return res;
		});
	} });
}
function instrumentD1Session(session) {
	session.prepare = instrumentPrepare(session.prepare);
	session.batch = instrumentBatch(session.batch);
	return session;
}
function _instrumentD1(db) {
	db.prepare = instrumentPrepare(db.prepare);
	db.batch = instrumentBatch(db.batch);
	db.exec = new Proxy(db.exec, { apply(target, thisArg, args) {
		const [query] = args;
		const queryText = query ? sanitizeSqlQuery(query) : void 0;
		return startSpan(createStartSpanOptions(queryText, "exec"), async () => {
			const res = await Reflect.apply(target, thisArg, args);
			createD1Breadcrumb(queryText, "exec");
			return res;
		});
	} });
	if ("withSession" in db && typeof db.withSession === "function") db.withSession = new Proxy(db.withSession, { apply(target, thisArg, args) {
		return instrumentD1Session(Reflect.apply(target, thisArg, args));
	} });
	return db;
}
function instrumentD1(db) {
	return ensureInstrumented(db, _instrumentD1);
}
export { instrumentD1 };

//# sourceMappingURL=instrumentD1.js.map