import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CLIENT_ADDRESS, CLIENT_PORT, DB_NAMESPACE, DB_OPERATION_NAME, DB_QUERY_SUMMARY, DB_QUERY_TEXT, DB_RESPONSE_RETURNED_ROWS, DB_RESPONSE_STATUS_CODE, DB_SYSTEM_NAME, ERROR_TYPE, FAAS_CRON, FAAS_TRIGGER, HTTP_METHOD, HTTP_REQUEST_METHOD, HTTP_RESPONSE_STATUS_CODE, HTTP_ROUTE, NETWORK_PEER_ADDRESS, NETWORK_PEER_PORT, NETWORK_TRANSPORT, NETWORK_TYPE, SERVER_ADDRESS, SERVER_PORT } from "@bugtrack/conventions/attributes";
import { BUGTRACK_API_VERSION, GLOBAL_OBJ, INTERNAL_setSegmentNameSourceIfSegment, SPAN_STATUS_ERROR, _INTERNAL_safeDateNow, _INTERNAL_safeMathRandom, addNonEnumerableProperty, captureCheckIn, captureException, debug, defineIntegration, dsnFromString, generateTraceId, getActiveSpan, getAsyncContextStrategy, getClient, getDefaultCurrentScope, getDefaultIsolationScope, getIsolationScope, getMainCarrier, getOriginalFunction, getRootSpan, hasSpanStreamingEnabled, isContinuingTrace, isError, isObjectLike, isPlainObject, parseStringToURLObject, registerExternalPropagationContext, setAsyncContextStrategy, spanToJSON, startInactiveSpan, startSpan, startSpanManual, stripUrlQueryAndFragment, updateSpanName, winterCGHeadersToDict, winterCGRequestToRequestData } from "@bugtrack/core";
import { AsyncLocalStorage } from "node:async_hooks";
import { isSpanContextValid, trace } from "@opentelemetry/api";
import "./shared-ai~index~index.no-diagnostic-channels.js";
import "./runtime-detection.js";
import { t as DEBUG_BUILD } from "./shared-ai~index~index.no-diagnostic-channels~index.request-handler~integrations/nitro/runtimePlugin.js";
import { DB, HTTP_SERVER, MIDDLEWARE } from "@bugtrack/conventions/op";
import { getClientIPAddress } from "@bugtrack/core/server";
// src/utils/setHttpServerSpanRouteAttribute.ts
/**
* Set the `http.route` attribute on the root HTTP server span for the current trace.
*
* No-op when there is no active span, no root span, or the root span is not an
* `http.server` span — so framework instrumentations can call this unconditionally
* without risking attribute pollution on non-HTTP root spans.
*/
function setHttpServerSpanRouteAttribute(route) {
	const activeSpan = getActiveSpan();
	if (!activeSpan) return;
	const rootSpan = getRootSpan(activeSpan);
	if (!rootSpan) return;
	const attributes = spanToJSON(rootSpan).attributes;
	if (attributes[BUGTRACK_OP] !== "http.server") return;
	const method = attributes[HTTP_REQUEST_METHOD] || attributes[HTTP_METHOD] || "GET";
	rootSpan.setAttribute(HTTP_ROUTE, route);
	rootSpan.updateName(`${method} ${route}`);
	rootSpan.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, "route");
}
// src/async-context.ts
/**
* Sets the async context strategy to use AsyncLocalStorage.
*
* Returns the underlying `AsyncLocalStorage` whose store is the `{ scope, isolationScope }` object, so
* callers (e.g. `@bugtrack/node-native`) can read scope out of it from a native thread.
*/
function setAsyncLocalStorageAsyncContextStrategy() {
	const asyncStorage = getAsyncContextStrategy(getMainCarrier()).getTracingChannelBinding?.()?.asyncLocalStorage ?? new AsyncLocalStorage();
	function getScopes() {
		const scopes = asyncStorage.getStore();
		if (scopes) return scopes;
		return {
			scope: getDefaultCurrentScope(),
			isolationScope: getDefaultIsolationScope()
		};
	}
	function withScope(callback) {
		const scope = getScopes().scope.clone();
		const isolationScope = getScopes().isolationScope;
		return asyncStorage.run({
			scope,
			isolationScope
		}, () => {
			return callback(scope);
		});
	}
	function withSetScope(scope, callback) {
		const isolationScope = getScopes().isolationScope;
		return asyncStorage.run({
			scope,
			isolationScope
		}, () => {
			return callback(scope);
		});
	}
	function withIsolationScope(callback) {
		const scope = getScopes().scope.clone();
		const isolationScope = getScopes().isolationScope.clone();
		if (!isContinuingTrace(scope.getPropagationContext())) scope.setPropagationContext({
			traceId: generateTraceId(),
			sampleRand: _INTERNAL_safeMathRandom()
		});
		return asyncStorage.run({
			scope,
			isolationScope
		}, () => {
			return callback(isolationScope);
		});
	}
	function withSetIsolationScope(isolationScope, callback) {
		const scope = getScopes().scope.clone();
		return asyncStorage.run({
			scope,
			isolationScope
		}, () => {
			return callback(isolationScope);
		});
	}
	setAsyncContextStrategy({
		withScope,
		withSetScope,
		withIsolationScope,
		withSetIsolationScope,
		getCurrentScope: () => getScopes().scope,
		getIsolationScope: () => getScopes().isolationScope,
		getTracingChannelBinding: () => {
			return { asyncLocalStorage: asyncStorage };
		}
	});
	return asyncStorage;
}
// src/opentelemetry.ts
const INTEGRATION_NAME$1 = "OpenTelemetry";
const _openTelemetryIntegration = (() => {
	return {
		name: INTEGRATION_NAME$1,
		setup() {
			registerExternalPropagationContext(() => {
				const activeSpan = trace.getActiveSpan();
				if (!activeSpan) return;
				const spanContext = activeSpan.spanContext();
				if (!isSpanContextValid(spanContext)) return;
				const { traceId, spanId } = spanContext;
				return {
					traceId,
					spanId
				};
			});
		}
	};
});
/**
* Connects BugTrack to an existing OpenTelemetry setup.
*
* Everything BugTrack sends that carries trace information (errors, logs, metrics and check-ins) is
* attached to the OpenTelemetry span that is active when it happens, so it shows up on the same
* trace as the spans your OpenTelemetry SDK exports. Outgoing request propagation is left to your
* OpenTelemetry propagator.
*
* An active BugTrack span still takes precedence, so this only changes what happens when BugTrack has no
* span of its own, which is the usual setup when OpenTelemetry owns tracing.
*
* This does not export any spans. Configure your own span exporter and point it at BugTrack using
* {@link getOtlpTracesEndpoint}.
*/
const openTelemetryIntegration = /* @__PURE__ */ defineIntegration(_openTelemetryIntegration);
/**
* Builds the URL and auth headers for BugTrack's OTLP traces endpoint, to configure an
* `OTLPTraceExporter` with.
*
* Returns `undefined` if the DSN cannot be parsed.
*
* @example
*
* ```javascript
* import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
* import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
* import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
*
* const provider = new NodeTracerProvider({
*   spanProcessors: [
*     new BatchSpanProcessor(new OTLPTraceExporter(BugTrack.getOtlpTracesEndpoint('__DSN__'))),
*   ],
* });
*
* provider.register();
*
* BugTrack.init({
*   dsn: '__DSN__',
*   integrations: [BugTrack.openTelemetryIntegration()],
* });
* ```
*/
function getOtlpTracesEndpoint(dsn) {
	const parsedDsn = dsnFromString(dsn);
	if (!parsedDsn) return;
	const { protocol, host, port, path, projectId, publicKey } = parsedDsn;
	const basePath = path ? `/${path}` : "";
	return {
		url: `${protocol}://${host}${port ? `:${port}` : ""}${basePath}/api/${projectId}/integration/otlp/v1/traces/`,
		headers: { "X-BugTrack-Auth": `BugTrack bugtrack_version=${BUGTRACK_API_VERSION}, bugtrack_key=${publicKey}` }
	};
}
// src/utils/sql.ts
const MAX_SUMMARY_LENGTH = 255;
const IDENTIFIER = "(?:\"[^\"]*\"|'[^']*'|`[^`]*`|[^\\s(,;).'\"`]+)";
const TABLE_NAME = /* @__PURE__ */ (() => `${IDENTIFIER}(?:\\.${IDENTIFIER})*`)();
const DDL_RE = /* @__PURE__ */ (() => new RegExp(`^\\s*(?<operation>(?:CREATE|DROP)\\s+(?:TABLE|INDEX)|ALTER\\s+TABLE)(?:\\s+IF\\s+(?:NOT\\s+)?EXISTS)?\\s+(?<table>${TABLE_NAME})`, "i"))();
const INSERT_RE = /* @__PURE__ */ (() => new RegExp(`^\\s*(?<operation>INSERT|REPLACE)(?:\\s+OR\\s+(?:ROLLBACK|ABORT|FAIL|IGNORE|REPLACE))?\\s+INTO(?:\\s+TABLE)?\\s+(?<table>${TABLE_NAME})`, "i"))();
const UPDATE_RE = /* @__PURE__ */ (() => new RegExp(`^\\s*(?<operation>UPDATE)(?:\\s+OR\\s+(?:ROLLBACK|ABORT|FAIL|IGNORE|REPLACE))?\\s+(?<table>${TABLE_NAME})`, "i"))();
const DELETE_RE = /* @__PURE__ */ (() => new RegExp(`^\\s*(?<operation>DELETE)\\s+FROM\\s+(?<table>${TABLE_NAME})`, "i"))();
const SELECT_RE = /^\s*(?:\(\s*)?(?<operation>SELECT)\b/i;
const PRAGMA_RE = /^\s*(?<operation>PRAGMA)\s+(?<command>\S+)/i;
const TOKEN_RE = /\b(?:FROM|JOIN)\s+|\(\s*(SELECT)\b|\b(?:UNION|INTERSECT|EXCEPT|MINUS)\s+(?:ALL\s+)?(SELECT)\b/gi;
const TABLE_REF_RE = /* @__PURE__ */ (() => new RegExp(`^${TABLE_NAME}`))();
const COMMA_TABLE_RE = /* @__PURE__ */ (() => new RegExp(`^\\s*,\\s*(${TABLE_NAME})`))();
const SUBQUERY_SELECT_RE = /^\(\s*(SELECT)\b/i;
/**
* Derives a low-cardinality summary from a SQL query for use as `db.query.summary`.
*
* Conforms to the OTEL semantic convention for generating query summaries:
* - Preserves original case of operations and identifiers (no normalization)
* - Uses format: `{operation} {target1} {target2} ...`
* - Strips filler words (INTO, FROM) from the operation
* - Captures multiple table targets (JOINs)
* - Handles INSERT...SELECT with both targets
* - Truncates to 255 characters without splitting mid-value
*
* @see https://opentelemetry.io/docs/specs/semconv/database/database-spans/#generating-a-summary-of-the-query
*/
function getSqlQuerySummary(query) {
	if (!query) return;
	const pragmaMatch = PRAGMA_RE.exec(query);
	if (pragmaMatch?.groups?.["operation"] && pragmaMatch.groups["command"]) {
		const operation = pragmaMatch.groups["operation"];
		const command = pragmaMatch.groups["command"];
		const parenIdx = command.indexOf("(");
		return truncate(`${operation} ${parenIdx >= 0 ? command.substring(0, parenIdx) : command}`);
	}
	const ddlMatch = DDL_RE.exec(query);
	if (ddlMatch?.groups?.["operation"] && ddlMatch.groups["table"]) return truncate(`${ddlMatch.groups["operation"]} ${ddlMatch.groups["table"]}`);
	const insertMatch = INSERT_RE.exec(query);
	if (insertMatch?.groups?.["operation"] && insertMatch.groups["table"]) {
		const parts = [insertMatch.groups["operation"], insertMatch.groups["table"]];
		const rest = query.slice(insertMatch[0].length);
		const subSelect = /\b(SELECT)\b/i.exec(rest);
		if (subSelect?.[1]) {
			parts.push(subSelect[1]);
			const selectTables = extractTableNames(rest.slice(subSelect.index));
			parts.push(...selectTables);
		}
		return truncate(parts.join(" "));
	}
	const updateMatch = UPDATE_RE.exec(query);
	if (updateMatch?.groups?.["operation"] && updateMatch.groups["table"]) return truncate(`${updateMatch.groups["operation"]} ${updateMatch.groups["table"]}`);
	const deleteMatch = DELETE_RE.exec(query);
	if (deleteMatch?.groups?.["operation"] && deleteMatch.groups["table"]) return truncate(`${deleteMatch.groups["operation"]} ${deleteMatch.groups["table"]}`);
	const selectMatch = SELECT_RE.exec(query);
	if (selectMatch?.groups?.["operation"]) {
		const tables = extractTableNames(query.slice(selectMatch[0].length));
		if (tables.length > 0) return truncate(`${selectMatch.groups["operation"]} ${tables.join(" ")}`);
		return selectMatch.groups["operation"];
	}
	return truncate(query.trim().split(/\s+/)[0] ?? query);
}
const LEADING_KEYWORD_RE = /^\s*(?:\(\s*)*([A-Za-z]+)\b/;
const CTE_MAIN_STATEMENT_RE = /\(|\)|\b(SELECT|INSERT|UPDATE|DELETE|MERGE|VALUES|TABLE)\b/gi;
/**
* Derives `db.operation.name` from a SQL query: the first operation keyword, in its original case.
*
* @see https://opentelemetry.io/docs/specs/semconv/registry/attributes/db/#db-operation-name
*/
function getSqlOperationName(query) {
	const match = query ? LEADING_KEYWORD_RE.exec(query) : null;
	const keyword = match?.[1];
	if (!query || !match || !keyword) return;
	return keyword.toUpperCase() === "WITH" ? getCteMainOperationName(query.slice(match[0].length)) : keyword;
}
/**
* The operation of a `WITH` query is its main statement: the first operation keyword outside the
* CTE bodies, which are all parenthesized. Counting parentheses is safe on a sanitized query, which
* has no literals or comments left.
*/
function getCteMainOperationName(query) {
	let depth = 0;
	for (const match of query.matchAll(CTE_MAIN_STATEMENT_RE)) if (match[0] === "(") depth++;
	else if (match[0] === ")") depth--;
	else if (depth === 0) return match[1];
}
function extractTableNames(sql) {
	const tables = [];
	TOKEN_RE.lastIndex = 0;
	let match;
	while ((match = TOKEN_RE.exec(sql)) !== null) {
		const table = match[1] || match[2];
		if (table) {
			tables.push(table);
			continue;
		}
		const rest = sql.slice(match.index + match[0].length);
		const subqueryMatch = SUBQUERY_SELECT_RE.exec(rest);
		if (subqueryMatch?.[1]) {
			tables.push(subqueryMatch[1]);
			TOKEN_RE.lastIndex = match.index + match[0].length + subqueryMatch[0].length;
			continue;
		}
		const tableMatch = TABLE_REF_RE.exec(rest);
		if (!tableMatch) continue;
		tables.push(tableMatch[0]);
		let afterTable = rest.slice(tableMatch[0].length);
		let commaMatch;
		while ((commaMatch = COMMA_TABLE_RE.exec(afterTable)) !== null) {
			if (!commaMatch[1]) break;
			tables.push(commaMatch[1]);
			afterTable = afterTable.slice(commaMatch[0].length);
		}
	}
	return tables;
}
function truncate(summary) {
	if (summary.length <= MAX_SUMMARY_LENGTH) return summary;
	const truncated = summary.substring(0, MAX_SUMMARY_LENGTH);
	const lastSpace = truncated.lastIndexOf(" ");
	return lastSpace > 0 ? truncated.substring(0, lastSpace) : truncated;
}
let integerLiteralRE;
let mssqlIntegerLiteralRE;
/**
* The lookbehind keeps `$n` and `?n` parameter placeholders out of the match. T-SQL has neither,
* and `$1000` there is a money literal, so `$` only guards a placeholder outside `mssql`.
*
* Lazy init: constructing a lookbehind at module scope evaluates it on import and crashes
* Safari <16.4 browser bundles that reach this file via the core barrel.
*/
function getIntegerLiteralRE(dialect) {
	if (dialect === "mssql") {
		if (!mssqlIntegerLiteralRE) mssqlIntegerLiteralRE = /* @__PURE__ */ new RegExp("(?<!\\?)-?\\b\\d+\\b", "g");
		return mssqlIntegerLiteralRE;
	}
	if (!integerLiteralRE) integerLiteralRE = /* @__PURE__ */ new RegExp("(?<![$?])-?\\b\\d+\\b", "g");
	return integerLiteralRE;
}
/**
* Maps a driver or `db.system.name` value to the dialect its statements are written in. Callers
* report different spellings for one engine: knex uses the driver name, Prisma the provider name,
* and OTel the semantic-convention name. An engine we do not know about is lexed as `standard`.
*/
function toSqlDialect(system) {
	if (system === "mysql" || system === "mysql2" || system === "mariadb") return "mysql";
	if (system === "mssql" || system === "sqlserver" || system === "microsoft.sql_server") return "mssql";
	return "standard";
}
const NO_RULES = {};
const DOLLAR_QUOTE_RE = /\$(?:[A-Za-z_]\w*)?\$/y;
/**
* Returns the index just past the run's closing `delimiter`, or -1 if the run never closes. The
* caller cannot derive that from the index alone: a query ending in `[a]]` consumed a doubled
* delimiter, not a closing one.
*
* A doubled delimiter (`''`) escapes itself in every dialect; backslash escapes are dialect- and
* context-dependent, so the caller decides.
*/
function findQuotedRunEnd(sql, start, delimiter, backslashEscapes) {
	for (let i = start + 1; i < sql.length; i++) {
		const char = sql[i];
		if (backslashEscapes && char === "\\") i++;
		else if (char === delimiter) {
			if (sql[i + 1] !== delimiter) return i + 1;
			i++;
		}
	}
	return -1;
}
function findBlockCommentEnd(sql, start, nested) {
	let depth = 1;
	let i = start + 2;
	while (i < sql.length && depth > 0) if (sql[i] === "*" && sql[i + 1] === "/") {
		depth--;
		i += 2;
	} else if (nested && sql[i] === "/" && sql[i + 1] === "*") {
		depth++;
		i += 2;
	} else i++;
	return i;
}
/**
* Replaces every string literal with `?` and drops every comment, in one pass.
*
* Doing this by scanning rather than by regex is what keeps quote state and comment state from
* being decided independently: a regex for `'...'` cannot see that the quote it stopped at was
* backslash-escaped, and a regex for `--...` cannot see that the `--` sits inside a literal. Both
* mistakes end with user data surviving into `db.query.text` and `db.query.summary`.
*
* Quoted identifiers are preserved — they are the table and column names the query summary is
* built from.
*/
function stripLiteralsAndComments(sql, dialect) {
	const [base, rules] = typeof dialect === "string" ? [dialect, NO_RULES] : ["standard", dialect];
	const isMysql = base === "mysql";
	const backslashEscapes = !!rules.backslashEscapes;
	const out = [];
	let i = 0;
	while (i < sql.length) {
		const char = sql.charAt(i);
		const next = sql[i + 1];
		if (char === "-" && next === "-" || (isMysql || rules.hashComments) && char === "#") {
			const lineEnd = sql.indexOf("\n", i);
			i = lineEnd === -1 ? sql.length : lineEnd;
			continue;
		}
		if (char === "/" && next === "*") {
			i = findBlockCommentEnd(sql, i, !!rules.nestedComments);
			continue;
		}
		if (base === "standard" && char === "$" && !isIdentifierChar(sql[i - 1])) {
			const tag = matchDollarQuoteTag(sql, i, rules.dollarQuote);
			if (tag) {
				const bodyEnd = sql.indexOf(tag, i + tag.length);
				i = bodyEnd === -1 ? sql.length : bodyEnd + tag.length;
				out.push("?");
				continue;
			}
		}
		const identifierCloser = getIdentifierCloser(char, base);
		if (identifierCloser) {
			const runEnd = findQuotedRunEnd(sql, i, identifierCloser, backslashEscapes);
			out.push(runEnd === -1 ? "?" : sql.slice(i, runEnd));
			i = runEnd === -1 ? sql.length : runEnd;
			continue;
		}
		if (char === "'" || char === "\"" && isMysql) {
			const prefix = char === "'" ? getLiteralPrefix(out, base) : void 0;
			if (prefix) out.pop();
			const runEnd = findQuotedRunEnd(sql, i, char, isMysql || backslashEscapes || prefix === "E");
			i = runEnd === -1 ? sql.length : runEnd;
			out.push("?");
			continue;
		}
		const literalLength = rules.matchLiteral?.(sql, i);
		if (literalLength) {
			out.push("?");
			i += literalLength;
			continue;
		}
		if (rules.isInlineData?.(sql, i, out)) break;
		out.push(char);
		i++;
	}
	return out.join("");
}
/**
* Returns the character that closes an identifier opened by `char`, or undefined if `char` opens
* none. SQL Server brackets close on `]`, and `]]` escapes a `]` inside the name, which is the same
* doubling rule `findQuotedRunEnd` applies to quotes.
*/
function getIdentifierCloser(char, dialect) {
	if (char === "`") return "`";
	if (char === "\"" && dialect !== "mysql") return "\"";
	return char === "[" && dialect === "mssql" ? "]" : void 0;
}
/** Whether `char` can appear inside an identifier. `undefined` (start of query) counts as a break. */
function isIdentifierChar(char) {
	return char !== void 0 && /[\w$]/.test(char);
}
/** Returns the opening dollar-quote tag at `start` (`$$` or `$tag$`), or undefined if there is none. */
function matchDollarQuoteTag(sql, start, pattern = DOLLAR_QUOTE_RE) {
	pattern.lastIndex = start;
	return pattern.exec(sql)?.[0];
}
/**
* Returns the literal-prefix character immediately before a `'`, if there is one: `X`/`B` for
* hex/binary literals, `N` for a national-character literal (SQL Server, MySQL), or `E` for a
* PostgreSQL escape string (which honors backslash escapes).
*/
function getLiteralPrefix(out, dialect) {
	const last = out[out.length - 1];
	if (last?.length !== 1 || isIdentifierChar(out[out.length - 2]?.slice(-1))) return;
	const prefix = last.toUpperCase();
	if (prefix === "X" || prefix === "B" || prefix === "N") return prefix;
	return prefix === "E" && dialect === "standard" ? "E" : void 0;
}
/**
* Sanitize SQL query as per the OTEL semantic conventions
* https://opentelemetry.io/docs/specs/semconv/database/database-spans/#sanitization-of-dbquerytext
*
* Parameter placeholders survive: PostgreSQL `$n`, SQLite `?n`, and named forms like `:name` and
* `@name`. Per the OTEL spec they mark a parameterized query, so only values (strings, numbers,
* booleans) are sanitized.
*
* Pass `dialect` when the statement comes from a driver whose literals are not standard-quoted;
* see {@link SqlDialect} and {@link SqlLexerRules}.
*/
function sanitizeSqlQuery(sqlQuery, dialect = "standard") {
	if (!sqlQuery) return "Unknown SQL Query";
	return stripLiteralsAndComments(sqlQuery, dialect).replace(/;\s*$/, "").replace(/^[\s;]+/, "").replace(/\s+/g, " ").trim().replace(/\b0x[0-9A-Fa-f]+/gi, "?").replace(/\b(?:TRUE|FALSE)\b/gi, "?").replace(/-?\b\d+\.?\d*[eE][+-]?\d+\b/g, "?").replace(/-?\b\d+\.\d+\b/g, "?").replace(/-?\.\d+\b/g, "?").replace(getIntegerLiteralRE(dialect), "?").replace(/\bIN\b\s*\(\s*\?(?:\s*,\s*\?)*\s*\)/gi, "IN (?)").replace(/\bIN\b\s*\(\s*\$\d+(?:\s*,\s*\$\d+)*\s*\)/gi, "IN ($?)");
}
/**
* Sanitizes a collected SQL statement into the query attributes the SQL integrations attach to
* their spans: `db.query.text`, `db.query.summary` and `db.operation.name`. All are `undefined`
* when there is no statement, so an empty query omits the attributes instead of reporting the
* sanitizer's fallback text.
*/
function getSqlQueryAttributes(sqlQuery, dialect) {
	const queryText = sqlQuery && sanitizeSqlQuery(sqlQuery, dialect) || void 0;
	return {
		[DB_QUERY_TEXT]: queryText,
		[DB_QUERY_SUMMARY]: getSqlQuerySummary(queryText),
		[DB_OPERATION_NAME]: getSqlOperationName(queryText)
	};
}
/**
* Names a SQL span with a low-cardinality name: `db.query.summary`, falling back to `db.namespace`
* and then `db.system.name`. `fallback` is the integration's name for a span with none of those.
*
* New SQL integrations should name their spans with this regardless of span streaming.
*/
function getLowCardinalitySqlSpanName(attributes, fallback) {
	return toSpanName(attributes[DB_QUERY_SUMMARY] || attributes[DB_NAMESPACE] || attributes[DB_SYSTEM_NAME], fallback);
}
/**
* Names a SQL span from its attributes. Streamed span names have to be low cardinality (see
* {@link getLowCardinalitySqlSpanName}); otherwise the sanitized `db.query.text` is used, which
* existing integrations keep for spans that aren't streamed.
*/
function getSqlSpanName(attributes, fallback) {
	const client = getClient();
	if (client && hasSpanStreamingEnabled(client)) return getLowCardinalitySqlSpanName(attributes, fallback);
	return toSpanName(attributes[DB_QUERY_TEXT], fallback);
}
function toSpanName(value, fallback) {
	return typeof value === "string" && value ? value : fallback;
}
// src/utils/returned-rows.ts
/**
* Sets `db.response.returned_rows` from a pg-style result (`{ rowCount, rows, fields }`), or an array of
* them (one per statement of a multi-statement query), summed. Sets nothing when no count is known.
*/
function setReturnedRows(span, results) {
	const counts = (Array.isArray(results) ? results : [results]).map(getRowCount).filter((count) => count != null);
	if (counts.length) span.setAttribute(DB_RESPONSE_RETURNED_ROWS, counts.reduce((sum, count) => sum + count, 0));
}
function getRowCount(result) {
	if (!isObjectLike(result)) return;
	const { rowCount, rows, fields } = result;
	if (Array.isArray(fields) && fields.length && typeof rowCount === "number") return rowCount;
	return Array.isArray(rows) ? rows.length : void 0;
}
/**
* Sets `db.response.returned_rows` from a mysql/mysql2 query result: the rows array of a read, or the
* `OkPacket`/`ResultSetHeader` of a write, which returns no rows. A multi-statement query results in
* an array of those, summed. Sets nothing for anything else.
*
* Pass the `sql` when rows may be arrays (mysql2's `rowsAsArray`).
*/
function setMysqlReturnedRows(span, result, sql) {
	const statements = isMultiStatementResult(result, sql) ? result : [result];
	let total = 0;
	for (const statement of statements) if (Array.isArray(statement)) total += statement.length;
	else if (!isMysqlWriteResult(statement)) return;
	span.setAttribute(DB_RESPONSE_RETURNED_ROWS, total);
}
function isMysqlWriteResult(result) {
	if (!isObjectLike(result)) return false;
	const { fieldCount, affectedRows } = result;
	return fieldCount === 0 && typeof affectedRows === "number" && "insertId" in result;
}
function isMultiStatementResult(result, sql) {
	return Array.isArray(result) && result.length > 0 && result.every((statement) => isMysqlWriteResult(statement) || Array.isArray(statement) && statement.every((row) => isPlainObject(row) || Array.isArray(row))) && (sql === void 0 || HAS_SEVERAL_STATEMENTS.test(sql) || result.some(isMysqlWriteResult));
}
const HAS_SEVERAL_STATEMENTS = /;\s*\S/;
// src/integrations/postgresjs-wrapper.ts
const CONNECTION_CONTEXT_SYMBOL = Symbol("bugtrackPostgresConnectionContext");
const INSTRUMENTED_MARKER = Symbol.for("bugtrack.instrumented.postgresjs");
const QUERY_FROM_INSTRUMENTED_SQL = Symbol.for("bugtrack.query.from.instrumented.sql");
const POSTGRESJS_WRAPPER_SPAN = Symbol.for("bugtrack.postgresjs.wrapper.span");
/**
* Instruments a postgres.js `sql` instance with BugTrack tracing.
*
* This is a portable instrumentation function that works in any environment
* (Node.js, Cloudflare Workers, etc.) without depending on OpenTelemetry.
*
* @example
* ```javascript
* import postgres from 'postgres';
* import * as BugTrack from '@bugtrack/cloudflare'; // or '@bugtrack/deno'
*
* const sql = BugTrack.instrumentPostgresJsSql(
*   postgres({ host: 'localhost', database: 'mydb' })
* );
*
* // All queries now create BugTrack spans
* await sql`SELECT * FROM users WHERE id = ${userId}`;
* ```
*/
function instrumentPostgresJsSql(sql, options) {
	if (!sql || typeof sql !== "function") {
		DEBUG_BUILD && debug.warn("instrumentPostgresJsSql: provided value is not a valid postgres.js sql instance");
		return sql;
	}
	return _instrumentSqlInstance(sql, {
		requireParentSpan: true,
		...options
	});
}
/**
* Instruments a sql instance by wrapping its query execution methods.
*/
function _instrumentSqlInstance(sql, options, parentConnectionContext) {
	if (sql[INSTRUMENTED_MARKER]) return sql;
	const proxiedSql = new Proxy(sql, {
		apply(target, thisArg, argumentsList) {
			const query = Reflect.apply(target, thisArg, argumentsList);
			if (isObjectLike(query) && "handle" in query) _wrapSingleQueryHandle(query, proxiedSql, options);
			return query;
		},
		get(target, prop) {
			const original = target[prop];
			if (typeof prop !== "string" || typeof original !== "function") return original;
			if (prop === "unsafe" || prop === "file") return _wrapQueryMethod(original, target, proxiedSql, options);
			if (prop === "begin" || prop === "reserve") return _wrapCallbackMethod(original, target, proxiedSql, options);
			return original;
		}
	});
	if (parentConnectionContext) proxiedSql[CONNECTION_CONTEXT_SYMBOL] = parentConnectionContext;
	else _attachConnectionContext(sql, proxiedSql);
	sql[INSTRUMENTED_MARKER] = true;
	proxiedSql[INSTRUMENTED_MARKER] = true;
	return proxiedSql;
}
/**
* Wraps query-returning methods (unsafe, file) to ensure their queries are instrumented.
*/
function _wrapQueryMethod(original, target, proxiedSql, options) {
	return function(...args) {
		const query = Reflect.apply(original, target, args);
		if (isObjectLike(query) && "handle" in query) _wrapSingleQueryHandle(query, proxiedSql, options);
		return query;
	};
}
/**
* Wraps callback-based methods (begin, reserve) to recursively instrument Sql instances.
* Note: These methods can also be used as tagged templates, which we pass through unchanged.
*
* Savepoint is not wrapped to avoid complex nested transaction instrumentation issues.
* Queries within savepoint callbacks are still instrumented through the parent transaction's Sql instance.
*/
function _wrapCallbackMethod(original, target, parentSqlInstance, options) {
	return function(...args) {
		const parentContext = parentSqlInstance[CONNECTION_CONTEXT_SYMBOL];
		if (!(typeof args[args.length - 1] === "function")) {
			const result = Reflect.apply(original, target, args);
			if (result && typeof result.then === "function") return result.then((sqlInstance) => {
				return _instrumentSqlInstance(sqlInstance, options, parentContext);
			});
			return result;
		}
		const callback = args.length === 1 ? args[0] : args[1];
		const wrappedCallback = function(sqlInstance) {
			const instrumentedSql = _instrumentSqlInstance(sqlInstance, options, parentContext);
			return callback(instrumentedSql);
		};
		const newArgs = args.length === 1 ? [wrappedCallback] : [args[0], wrappedCallback];
		return Reflect.apply(original, target, newArgs);
	};
}
/**
* Wraps a single query's handle method to create spans.
*/
function _wrapSingleQueryHandle(query, sqlInstance, options) {
	if (query.handle?.__bugtrackWrapped) return;
	query[QUERY_FROM_INSTRUMENTED_SQL] = true;
	const originalHandle = query.handle;
	const wrappedHandle = async function(...args) {
		if (this.executed || !_shouldCreateSpans(options)) return originalHandle.apply(this, args);
		const queryAttributes = getSqlQueryAttributes(_reconstructQuery(query.strings));
		const sanitizedSqlQuery = queryAttributes[DB_QUERY_TEXT] ?? "";
		const connectionContext = sqlInstance ? sqlInstance[CONNECTION_CONTEXT_SYMBOL] : void 0;
		const attributes = {
			[BUGTRACK_OP]: DB,
			[BUGTRACK_ORIGIN]: "auto.db.postgresjs",
			[DB_SYSTEM_NAME]: "postgres",
			...queryAttributes,
			...connectionContext && _getConnectionAttributes(connectionContext)
		};
		return startSpanManual({
			name: getSqlSpanName(attributes, "postgresjs.query"),
			attributes
		}, (span) => {
			addNonEnumerableProperty(span, POSTGRESJS_WRAPPER_SPAN, true);
			if (options.requestHook) try {
				options.requestHook(span, sanitizedSqlQuery, connectionContext);
			} catch (e) {
				span.setAttribute("bugtrack.hook.error", "requestHook failed");
				DEBUG_BUILD && debug.error("Error in requestHook for PostgresJs instrumentation:", e);
			}
			_wrapQuerySettlement(this, span, queryAttributes[DB_OPERATION_NAME]);
			try {
				return originalHandle.apply(this, args);
			} catch (e) {
				span.setStatus({
					code: SPAN_STATUS_ERROR,
					message: e instanceof Error ? e.message : "unknown_error"
				});
				span.end();
				throw e;
			}
		});
	};
	wrappedHandle.__bugtrackWrapped = true;
	query.handle = wrappedHandle;
}
/**
* Whether `span` was started by {@link instrumentPostgresJsSql}.
*
* @internal Exported for the diagnostics-channel integration.
*/
function _isPostgresJsWrapperSpan(span) {
	return !!span && POSTGRESJS_WRAPPER_SPAN in span;
}
/**
* Determines whether a span should be created based on the current context.
* If `requireParentSpan` is set to true in the options, a span will
* only be created if there is a parent span available.
*/
function _shouldCreateSpans(options) {
	return getActiveSpan() !== void 0 || !options.requireParentSpan;
}
/**
* Reconstructs the full SQL query from template strings with PostgreSQL placeholders.
*
* For sql`SELECT * FROM users WHERE id = ${123} AND name = ${'foo'}`:
*   strings = ["SELECT * FROM users WHERE id = ", " AND name = ", ""]
*   returns: "SELECT * FROM users WHERE id = $1 AND name = $2"
*
* @internal Exported for testing only
*/
function _reconstructQuery(strings) {
	if (!strings?.length) return;
	if (strings.length === 1) return strings[0] || void 0;
	return strings.reduce((acc, str, i) => i === 0 ? str : `${acc}$${i}${str}`, "");
}
/**
* Returns connection context attributes.
*
* @internal Exported for the diagnostics-channel integration.
*/
function _getConnectionAttributes(connectionContext) {
	const attributes = {};
	const portNumber = connectionContext.ATTR_SERVER_PORT ? parseInt(connectionContext.ATTR_SERVER_PORT, 10) : void 0;
	const dbNamespace = connectionContext.ATTR_DB_NAMESPACE;
	const serverAddress = connectionContext.ATTR_SERVER_ADDRESS;
	if (dbNamespace) attributes[DB_NAMESPACE] = dbNamespace;
	if (serverAddress) attributes[SERVER_ADDRESS] = serverAddress;
	if (portNumber !== void 0 && !isNaN(portNumber)) attributes[SERVER_PORT] = portNumber;
	return attributes;
}
/**
* Builds a {@link PostgresConnectionContext} from postgres.js' parsed options
* (which store `host`/`port` as arrays). Defaults to 'localhost'/5432.
*
* @internal Exported for the diagnostics-channel integration.
*/
function _buildConnectionContext(options) {
	const host = options.host?.[0] || "localhost";
	const port = options.port?.[0] || 5432;
	return {
		ATTR_DB_NAMESPACE: typeof options.database === "string" && options.database !== "" ? options.database : void 0,
		ATTR_SERVER_ADDRESS: host,
		ATTR_SERVER_PORT: String(port)
	};
}
/**
* Wrap `query.resolve`/`query.reject` so the span ends when the query settles.
*
* `Query extends Promise` and `async handle()` only dispatches — its promise
* resolves immediately, long before the query completes. postgres.js signals
* completion by calling `this.resolve`/`this.reject`, so we own the span end
* there. Wrapping happens at handle-start because `reject` can fire
* synchronously during dispatch and `cursor()` reassigns both before executing.
*/
function _wrapQuerySettlement(query, span, operationName, onSettle) {
	const originalResolve = query.resolve;
	if (typeof originalResolve === "function") query.resolve = function(...resolveArgs) {
		onSettle?.();
		try {
			const command = resolveArgs[0]?.command;
			span.setAttribute(DB_OPERATION_NAME, command || operationName);
			if (!query.cursorFn) setPostgresJsReturnedRows(span, resolveArgs[0]);
			span.end();
		} catch (e) {
			DEBUG_BUILD && debug.error("[instrumentation:postgresjs] error ending span in resolve:", e);
		}
		return originalResolve.apply(this, resolveArgs);
	};
	const originalReject = query.reject;
	if (typeof originalReject === "function") query.reject = function(...rejectArgs) {
		onSettle?.();
		try {
			const err = rejectArgs[0];
			span.setStatus({
				code: SPAN_STATUS_ERROR,
				message: err?.message || "unknown_error"
			});
			span.setAttribute(DB_RESPONSE_STATUS_CODE, err?.code || "unknown");
			span.setAttribute(ERROR_TYPE, err?.name || "unknown");
			span.end();
		} catch (e) {
			DEBUG_BUILD && debug.error("[instrumentation:postgresjs] error ending span in reject:", e);
		}
		return originalReject.apply(this, rejectArgs);
	};
}
/**
* Sets `db.response.returned_rows` from what a postgres.js query resolves with: a `Result`, or one per
* statement for a multi-statement `simple()` query. A `Result`'s `count` is the server's count, which also
* covers the rows `forEach()` streamed, but for a write without `RETURNING` it's the affected rows.
*/
function setPostgresJsReturnedRows(span, result) {
	const results = isPostgresJsResult(result) ? [result] : Array.isArray(result) && result.length && result.every(isPostgresJsResult) ? result : void 0;
	if (results) setReturnedRows(span, results.map((r) => ({
		rowCount: r.count,
		rows: r,
		fields: r.columns
	})));
}
function isPostgresJsResult(result) {
	return Array.isArray(result) && "count" in result && "command" in result;
}
/**
* Extracts and stores connection context from sql.options.
*/
function _attachConnectionContext(sql, proxiedSql) {
	const sqlInstance = sql;
	if (!sqlInstance.options || typeof sqlInstance.options !== "object") return;
	proxiedSql[CONNECTION_CONTEXT_SYMBOL] = _buildConnectionContext(sqlInstance.options);
}
// src/integrations/vercel-crons.ts
const INTEGRATION_NAME = "VercelCrons";
const _vercelCronsIntegration = ((options = {}) => {
	const { isRequestSpan = (span) => getRootSpan(span) === span } = options;
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			let crons;
			const runningCheckIns = /* @__PURE__ */ new WeakMap();
			const monitoredRequests = /* @__PURE__ */ new WeakSet();
			client.on("spanStart", (span) => {
				const cronsJson = GLOBAL_OBJ._bugtrackVercelCronsConfig;
				if (!cronsJson || !isRequestSpan(span)) return;
				const isolationScope = getIsolationScope();
				if (monitoredRequests.has(isolationScope)) return;
				crons ?? (crons = parseVercelCrons(cronsJson));
				const cron = findCronOfRequest(crons, isolationScope.getScopeData().sdkProcessingMetadata.normalizedRequest);
				if (!cron) return;
				monitoredRequests.add(isolationScope);
				const rootSpan = getRootSpan(span);
				rootSpan.setAttributes({
					[FAAS_CRON]: cron.schedule,
					[FAAS_TRIGGER]: "timer"
				});
				runningCheckIns.set(rootSpan, startCheckIn(cron));
			});
			client.on("afterSpanEnd", (span) => {
				const checkIn = runningCheckIns.get(span);
				if (!checkIn) return;
				runningCheckIns.delete(span);
				finishCheckIn(span, checkIn);
			});
		}
	};
});
/**
* Sends Crons check-ins for the cron jobs of `vercel.json`, which Vercel runs as GET requests with a `vercel-cron`
* user agent. The monitor slug is the path of the cron job, and its schedule is the monitor config.
* The root span of the request gets the `faas.cron` and `faas.trigger` attributes.
*
* A check-in covers the whole request, so tracing must be enabled (any sample rate).
* The SDK build plugin injects the cron jobs. Without them, this integration does nothing.
*/
const vercelCronsIntegration = /* @__PURE__ */ defineIntegration(_vercelCronsIntegration);
function parseVercelCrons(cronsJson) {
	let crons;
	try {
		crons = JSON.parse(cronsJson);
	} catch {
		DEBUG_BUILD && debug.warn(`[${INTEGRATION_NAME}] Could not parse the cron jobs of vercel.json.`);
		return [];
	}
	return Array.isArray(crons) ? crons.filter(isVercelCron).map(toMonitoredCron) : [];
}
function isVercelCron(cron) {
	return typeof cron === "object" && cron !== null && "path" in cron && typeof cron.path === "string" && "schedule" in cron && typeof cron.schedule === "string";
}
function toMonitoredCron({ path, schedule }) {
	return {
		path,
		pathname: stripUrlQueryAndFragment(path),
		schedule,
		monitorSlug: path,
		monitorConfig: {
			maxRuntime: 720,
			schedule: {
				type: "crontab",
				value: schedule
			}
		}
	};
}
function findCronOfRequest(crons, request) {
	const userAgent = request?.headers?.["user-agent"];
	if (!request?.url || !userAgent?.includes("vercel-cron")) return;
	const url = parseStringToURLObject(request.url);
	if (!url) return;
	const path = `${url.pathname}${url.search}`;
	const cronWithSamePath = crons.find((cron) => cron.path === path);
	if (cronWithSamePath) return cronWithSamePath;
	const cronsWithSamePathname = crons.filter((cron) => cron.pathname === url.pathname);
	return cronsWithSamePathname.length === 1 ? cronsWithSamePathname[0] : void 0;
}
function startCheckIn(cron) {
	const checkInId = captureCheckIn({
		monitorSlug: cron.monitorSlug,
		status: "in_progress"
	}, cron.monitorConfig);
	DEBUG_BUILD && debug.log(`[${INTEGRATION_NAME}] Started check-in "${checkInId}" for "${cron.monitorSlug}".`);
	return {
		checkInId,
		cron,
		startTimeInSeconds: _INTERNAL_safeDateNow() / 1e3
	};
}
function finishCheckIn(span, { checkInId, cron, startTimeInSeconds }) {
	const status = hasCronRunFailed(span) ? "error" : "ok";
	captureCheckIn({
		checkInId,
		monitorSlug: cron.monitorSlug,
		status,
		duration: _INTERNAL_safeDateNow() / 1e3 - startTimeInSeconds
	}, cron.monitorConfig);
	DEBUG_BUILD && debug.log(`[${INTEGRATION_NAME}] Finished check-in "${checkInId}" with status "${status}".`);
}
function hasCronRunFailed(span) {
	const { status, attributes } = spanToJSON(span);
	const statusCode = attributes[HTTP_RESPONSE_STATUS_CODE];
	return !!status && status !== "ok" || typeof statusCode === "number" && statusCode >= 300;
}
// src/integrations/hono/constants.ts
const INTERNAL_REQUEST_ORIGIN = "auto.http.hono.internal_request";
const BUGTRACK_HONO_MIDDLEWARE = "__BUGTRACK_HONO_MIDDLEWARE__";
const BUGTRACK_MIDDLEWARE_SPAN = "__BUGTRACK_MIDDLEWARE_SPAN__";
// src/integrations/hono/bugtrackOriginalTraps.ts
/**
* Proxy traps that expose `original` as `__bugtrack_original__` on a wrapping Proxy without defining it on the target,
* which is the original itself. `functionToStringIntegration` only unwraps own properties, so the property has to
* look like an own one too.
*/
function bugtrackOriginalTraps(original) {
	return {
		get(target, prop, receiver) {
			if (prop === "__bugtrack_original__") return original;
			return Reflect.get(target, prop, receiver);
		},
		getOwnPropertyDescriptor(target, prop) {
			if (prop === "__bugtrack_original__") return {
				value: original,
				writable: true,
				enumerable: false,
				configurable: true
			};
			return Reflect.getOwnPropertyDescriptor(target, prop);
		}
	};
}
// src/integrations/hono/patchAppRequest.ts
const INTERNAL_REQUEST_OP = HTTP_SERVER;
const INTERNAL_REQUEST_SPAN_ACTIVE = Symbol.for("bugtrack.hono.internalRequestSpanActive");
/** Whether the instance `app.request` Proxy is currently opening an internal-request span. */
function isInternalRequestSpanActive() {
	return !!globalThis[INTERNAL_REQUEST_SPAN_ACTIVE];
}
function setInternalRequestSpanActive(active) {
	globalThis[INTERNAL_REQUEST_SPAN_ACTIVE] = active;
}
function stripQueryAndHash(path) {
	const end = path.search(/[?#]/);
	return end === -1 ? path : path.slice(0, end);
}
/**
* Derive the span-name path from an `app.request()` argument, mirroring Hono's own handling so the
* name matches the path actually dispatched, with the query/hash stripped so they can't leak into
* span names or inflate cardinality.
*
* Hono treats an absolute `http(s)://` input as a full URL and everything else as a path under
* `http://localhost` (see `hono-base`'s `request`). We prepend that same fixed host rather than
* resolving the string as a URL reference: resolution rewrites protocol-relative inputs
* (`//example.com/foo` → host `example.com`, dropping the segment Hono keeps in the path) and throws
* on inputs Hono accepts (`//`, `http:`). This runs before the underlying dispatch, so it must never
* throw — the `catch` is a final guard against any remaining malformed input.
*/
function extractPathname(input) {
	if (typeof input === "string") try {
		return (/^https?:\/\//.test(input) ? new URL(input) : new URL(`http://localhost${input.startsWith("/") ? "" : "/"}${input}`)).pathname;
	} catch {
		return stripQueryAndHash(input);
	}
	if (input instanceof Request) return new URL(input.url).pathname;
	return input instanceof URL ? input.pathname : "/";
}
/**
* Patches `app.request()` on a Hono instance so that each internal dispatch
* is traced as an `http.server` span — child of whatever span is active at
* the call site.
*
* `.request()` is a class field (arrow function), so this must run per-instance.
* Idempotent: safe to call multiple times on the same instance.
*/
function patchAppRequest(app) {
	if (getOriginalFunction(app.request)) {
		DEBUG_BUILD && debug.log("[hono] app.request already patched — skipping.");
		return;
	}
	const originalRequest = app.request;
	app.request = new Proxy(originalRequest, {
		apply(_target, thisArg, args) {
			const [input, requestInit, ...rest] = args;
			if (!getActiveSpan()) return Reflect.apply(_target, thisArg, args);
			let method = requestInit?.method ?? (input instanceof Request ? input.method : "GET");
			method = method.toUpperCase();
			const path = extractPathname(input);
			return startSpan({
				name: `${method} ${path}`,
				onlyIfParent: true,
				attributes: {
					[BUGTRACK_OP]: INTERNAL_REQUEST_OP,
					[BUGTRACK_ORIGIN]: INTERNAL_REQUEST_ORIGIN
				}
			}, () => {
				setInternalRequestSpanActive(true);
				try {
					return Reflect.apply(_target, thisArg, [
						input,
						requestInit,
						...rest
					]);
				} finally {
					setInternalRequestSpanActive(false);
				}
			});
		},
		...bugtrackOriginalTraps(originalRequest)
	});
	DEBUG_BUILD && debug.log("[hono] Patched app.request for internal dispatch tracing.");
}
// src/integrations/hono/defaultShouldHandleError.ts
/**
* Default implementation of the `shouldHandleError` callback.
*
* Returns `true` (capture) for 5xx errors and any error without a `status` property
*
* Returns `false` (skip) for 3xx and 4xx errors (they still generate spans and transactions for tracing)
*
* Checks any error-like value that carries a numeric `status` property. This covers
* Hono's `HTTPException`, third-party middleware errors, and custom error subclasses.
*/
function defaultShouldHandleError(error) {
	if (!isObjectLike(error)) return true;
	const status = error.status;
	return !(typeof status === "number" && status >= 300 && status < 500);
}
// src/integrations/hono/wrapMiddlewareSpan.ts
const MIDDLEWARE_ORIGIN = "auto.middleware.hono";
/**
* Wraps a Hono middleware handler so that its execution is traced as a BugTrack span.
* Explicitly parents each span under the root (transaction) span so that all middleware
* spans are siblings — even when OTel instrumentation introduces nested active contexts
* (onion order: A → B → handler → B → A would otherwise nest B under A).
*/
function wrapMiddlewareWithSpan(handler) {
	const marks = handler;
	if (marks["__BUGTRACK_HONO_MIDDLEWARE__"] || marks["__BUGTRACK_MIDDLEWARE_SPAN__"] === false) return handler;
	if (getOriginalFunction(handler)) return handler;
	return new Proxy(handler, {
		async apply(_target, _thisArg, args) {
			const [context, next] = args;
			const activeSpan = getActiveSpan();
			const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
			const spanName = marks[BUGTRACK_MIDDLEWARE_SPAN];
			const span = startInactiveSpan({
				name: typeof spanName === "string" ? spanName : handler.name || "<anonymous>",
				onlyIfParent: true,
				parentSpan: rootSpan,
				attributes: {
					[BUGTRACK_OP]: MIDDLEWARE,
					[BUGTRACK_ORIGIN]: MIDDLEWARE_ORIGIN
				}
			});
			try {
				return await handler(context, next);
			} catch (error) {
				if (defaultShouldHandleError(error)) span.setStatus({
					code: SPAN_STATUS_ERROR,
					message: "internal_error"
				});
				throw error;
			} finally {
				span.end();
			}
		},
		...bugtrackOriginalTraps(handler)
	});
}
// src/integrations/hono/patchAppUse.ts
const patchedUseInstances = /* @__PURE__ */ new WeakSet();
const patchedMethodInstances = /* @__PURE__ */ new WeakSet();
const HTTP_METHODS = [
	"get",
	"post",
	"put",
	"delete",
	"options",
	"patch",
	"all",
	"query"
];
/**
* Patches `app.use` (instance own property) on a Hono instance to instrument middleware at registration time.
*
* Must be per-instance because `use` is a class field, not a prototype method.
* Idempotent.
*/
function patchAppUse(app) {
	if (patchedUseInstances.has(app)) {
		DEBUG_BUILD && debug.log("[hono] app.use already patched — skipping.");
		return;
	}
	patchedUseInstances.add(app);
	app.use = new Proxy(app.use, { apply(target, thisArg, args) {
		const [first, ...rest] = args;
		if (typeof first === "string") {
			const wrappedHandlers = rest.map((handler) => wrapMiddlewareWithSpan(handler));
			return Reflect.apply(target, thisArg, [first, ...wrappedHandlers]);
		}
		const allHandlers = [first, ...rest].map((handler) => wrapMiddlewareWithSpan(handler));
		return Reflect.apply(target, thisArg, allHandlers);
	} });
}
/**
* Patches HTTP method class fields to instrument inline middleware at registration time.
*
* For `app.get('/path', mw1, mw2, handler)`, all handlers except the last are middleware and get wrapped with spans.
* The final handler (the route handler) is already covered by the root http.server transaction.
*/
function patchHttpMethodHandlers(app) {
	if (patchedMethodInstances.has(app)) {
		DEBUG_BUILD && debug.log("[hono] HTTP method handlers already patched - skipping.");
		return;
	}
	patchedMethodInstances.add(app);
	for (const method of HTTP_METHODS) patchRegistrationMethod(app, method, wrapInlineMiddleware);
	patchRegistrationMethod(app, "on", (args) => {
		const [method, path, ...handlers] = args;
		return [
			method,
			path,
			...wrapInlineMiddleware(handlers)
		];
	});
}
/**
* Given `[path?, ...handlers]` or `[...handlers]`, wraps all handlers except the last one with spans.
* The last handler is the route handler and is left as-is.
*/
function wrapInlineMiddleware(args) {
	const handlersStart = typeof args[0] === "string" ? 1 : 0;
	if (args.slice(handlersStart).length <= 1) return args;
	const wrapped = [...args];
	for (let i = handlersStart; i < wrapped.length - 1; i++) wrapped[i] = wrapMiddlewareWithSpan(wrapped[i]);
	return wrapped;
}
function patchRegistrationMethod(app, method, transformArgs) {
	const registration = Reflect.get(app, method);
	if (typeof registration !== "function") return;
	const patchedRegistration = new Proxy(registration, { apply(target, thisArg, args) {
		return Reflect.apply(target, thisArg, transformArgs(args));
	} });
	Reflect.set(app, method, patchedRegistration);
}
// src/integrations/hono/isMiddleware.ts
const COMPOSED_HANDLER = "__COMPOSED_HANDLER";
/**
* Infers whether a Hono route entry is a middleware (rather than a route handler).
*
* Hono has no "isMiddleware" flag, so we rely on arity: middleware is `(context, next)` (arity >= 2)
* while route handlers are `(context)` (arity < 2). `onError`-wrapped sub-app handlers are unwrapped
* first so we check the original handler's arity, not the wrapper's `(c, next)` signature.
* https://github.com/honojs/hono/blob/97c6fe1f12298c715eb7b2da65b4b6e0d81682bb/src/utils/handler.ts#L8
*
* This is only one signal — callers that must classify inline middleware sharing a method+path with
* their handler additionally need positional information (`getMiddlewareFlags`).
*/
function isMiddleware(handler) {
	if (typeof handler !== "function") return false;
	const composed = handler[COMPOSED_HANDLER];
	return (typeof composed === "function" ? composed : handler).length >= 2;
}
/**
* Tells for each route if it is a middleware. Hono has no flag for this. In a method+path group, the
* last handler is the route handler (`app.get('/path', mw, handler)`). `.use()` adds middleware with
* method `ALL` and no route handler, so for `ALL` routes the arity also counts. Arity alone is not
* enough, because a route handler can declare an unused `next`.
*/
function getMiddlewareFlags(routes) {
	const groupKey = (route) => `${route.method}\0${route.path}`;
	const lastIndexByKey = new Map(routes.map((route, i) => [groupKey(route), i]));
	return routes.map((route, i) => lastIndexByKey.get(groupKey(route)) !== i || route.method === "ALL" && isMiddleware(route.handler));
}
// src/integrations/hono/patchRoute.ts
/**
* Creates the two-phase state machine for the route hook.
*
* - Pre-activation: collects sub-app references into a pending set.
* - Post-activation: instruments sub-apps immediately at mount time.
*/
function createRouteHook() {
	const pendingSubApps = /* @__PURE__ */ new Set();
	let activated = false;
	return {
		handle: {
			activate: () => {
				activated = true;
			},
			getPendingSubApps: () => pendingSubApps
		},
		onSubAppMounted: (subApp) => {
			if (activated) {
				DEBUG_BUILD && debug.log(`[hono] Instrumenting sub-app at mount time (${subApp.routes.length} routes).`);
				wrapSubAppMiddleware(subApp.routes);
				patchAppRequest(subApp);
			} else {
				DEBUG_BUILD && debug.log(`[hono] Collecting sub-app for deferred instrumentation (${subApp.routes.length} routes).`);
				pendingSubApps.add(subApp);
			}
		}
	};
}
/**
* Installs a hook on `HonoBase.prototype.route` to intercept sub-app mounting.
*
* `honoBaseProto` is `HonoBase.prototype`, where `route` is defined — one level above the concrete
* subclass. Callers derive it from a live app instance (`Object.getPrototypeOf(Object.getPrototypeOf(app))`)
* or from the `Hono` class (`Object.getPrototypeOf(Hono.prototype)`), so the instrumentation never
* imports `hono` itself.
*
* Returns a handle with `activate()` and `getPendingSubApps()`.
* Idempotent: subsequent calls return the same handle
*/
function installRouteHookOnPrototype(honoBaseProto) {
	const noopHandle = {
		activate: () => {},
		getPendingSubApps: () => /* @__PURE__ */ new Set()
	};
	if (!honoBaseProto || typeof honoBaseProto.route !== "function") {
		DEBUG_BUILD && debug.warn("[hono] Could not find HonoBase.prototype.route — sub-app instrumentation disabled.");
		return noopHandle;
	}
	if (getOriginalFunction(honoBaseProto.route)) return honoBaseProto.__bugtrackRouteHook__ ?? noopHandle;
	const originalRoute = honoBaseProto.route;
	const { handle, onSubAppMounted } = createRouteHook();
	honoBaseProto.route = new Proxy(originalRoute, {
		apply(_target, thisArg, args) {
			const [, subApp] = args;
			if (subApp && Array.isArray(subApp.routes)) onSubAppMounted(subApp);
			return Reflect.apply(_target, thisArg, args);
		},
		...bugtrackOriginalTraps(originalRoute)
	});
	honoBaseProto.__bugtrackRouteHook__ = handle;
	DEBUG_BUILD && debug.log("[hono] Installed route hook on HonoBase.prototype.");
	return handle;
}
const ERROR_AND_NOT_FOUND_METHODS = /* @__PURE__ */ new Set(["@ERROR", "@NOT_FOUND"]);
/**
* Wraps the middleware handlers of a sub-app's routes in spans.
*/
function wrapSubAppMiddleware(routes) {
	const middlewareFlags = getMiddlewareFlags(routes);
	for (const [i, route] of routes.entries()) if (middlewareFlags[i] && !ERROR_AND_NOT_FOUND_METHODS.has(route.method) && typeof route.handler === "function") route.handler = wrapMiddlewareWithSpan(route.handler);
}
// src/integrations/hono/applyPatches.ts
let _routeHook;
/**
* Hooks `HonoBase.prototype.route` at import time, before `bugtrack()` runs.
*
* Collecting sub-app references early ensures nothing is missed if sub-apps are mounted synchronously
* before the `bugtrack()` middleware is registered. The `Hono` class is passed in by the caller (the
* `@bugtrack/hono` SDK, where `hono` is a peer dependency) so this module never imports `hono` itself;
* `HonoBase.prototype` is one level above the class prototype.
*/
function earlyPatchHono(honoClass) {
	_routeHook ?? (_routeHook = installRouteHookOnPrototype(Object.getPrototypeOf(honoClass.prototype)));
}
/**
* Instruments a Hono app instance for BugTrack tracing in middleware and route handlers.
*
* - `use` and `request` are per-instance class fields → must be patched on the instance.
* - `route` is a prototype method → hooked once globally, covers all instances.
* - Retroactively instruments sub-apps mounted before `bugtrack()` was called.
*/
function applyPatches(app) {
	_routeHook = installRouteHookOnPrototype(Object.getPrototypeOf(Object.getPrototypeOf(app)));
	patchAppUse(app);
	patchHttpMethodHandlers(app);
	patchAppRequest(app);
	_routeHook.activate();
	const pendingSubApps = _routeHook.getPendingSubApps();
	if (pendingSubApps.size > 0) DEBUG_BUILD && debug.log(`[hono] ${pendingSubApps.size} sub-app(s) were mounted before bugtrack(). Tracing is applied retroactively. Consider registering bugtrack() before calling app.route().`);
	for (const subApp of pendingSubApps) {
		wrapSubAppMiddleware(subApp.routes);
		patchAppRequest(subApp);
	}
	pendingSubApps.clear();
}
/**
* Applies BugTrack's Hono span patches to an app instance.
*
* Typed loosely (`object`) so the real `hono` `Hono<E, S, P>` type used by the `@bugtrack/hono` SDK is
* accepted without a cast; internally it is treated as the vendored {@link Hono} shape.
*/
function applyHonoPatches(app) {
	applyPatches(app);
}
// src/integrations/hono/connInfo.ts
const READERS = {
	node: (context) => {
		const env = context.env;
		const socket = (env?.server ?? env)?.incoming?.socket;
		return socket ? {
			address: socket.remoteAddress,
			port: socket.remotePort,
			addressType: socket.remoteFamily
		} : void 0;
	},
	bun: (context) => {
		const env = context.env;
		const info = (env?.server ?? env)?.requestIP?.(context.req.raw);
		return info ? {
			address: info.address,
			port: info.port,
			addressType: info.family
		} : void 0;
	},
	deno: (context) => {
		const remoteAddr = context.env?.remoteAddr;
		return remoteAddr ? {
			address: remoteAddr.hostname,
			port: remoteAddr.port,
			transport: remoteAddr.transport
		} : void 0;
	},
	cloudflare: (context) => {
		const address = context.req.raw.headers.get("cf-connecting-ip");
		return address ? { address } : void 0;
	}
};
/** Gives `undefined` when the runtime object is missing or a read throws. */
function readConnInfo(context, runtime) {
	try {
		return READERS[runtime](context);
	} catch {
		return;
	}
}
// src/integrations/hono/hono-context.ts
/**
* Checks whether the given Hono context has a fetch event.
*/
function hasFetchEvent(c) {
	let hasFetchEvent = true;
	try {
		c.event;
	} catch {
		hasFetchEvent = false;
	}
	return hasFetchEvent;
}
// src/integrations/hono/matchResult.ts
const ROUTE_HANDLER_INDEX = Symbol.for("bugtrack.hono.routeHandlerIndex");
const RECORDS_ROUTE_HANDLER_INDEX = Symbol.for("bugtrack.hono.recordsRouteHandlerIndex");
const ON_ROUTE_HANDLER_START = Symbol.for("bugtrack.hono.onRouteHandlerStart");
function isMatchedHandler(entry) {
	const pair = Array.isArray(entry) ? entry[0] : void 0;
	if (!Array.isArray(pair)) return false;
	const [handler, route] = pair;
	return typeof handler === "function" && isPlainObject(route) && typeof route.method === "string" && typeof route.path === "string" && typeof route.handler === "function";
}
/** The match result is internal to Hono. The SDK uses it only in the shape that `compose` reads. */
function isMatchedHandlerList(handlers) {
	return Array.isArray(handlers) && handlers.every(isMatchedHandler);
}
/**
* Reads the match result like `hono/route` does (Hono 4.8+). Hono does not export the getter's symbol,
* so this looks for a symbol getter that returns a match result.
* https://github.com/honojs/hono/blob/v5.0.0-rc.1/src/helper/route/index.ts#L32-L34
*/
function getMatchedHandlers(context) {
	const requestProto = Object.getPrototypeOf(context.req);
	if (!requestProto) return;
	for (const key of Object.getOwnPropertySymbols(requestProto)) {
		if (typeof Object.getOwnPropertyDescriptor(requestProto, key)?.get !== "function") continue;
		const matchResult = Reflect.get(context.req, key);
		if (Array.isArray(matchResult) && isMatchedHandlerList(matchResult[0])) return matchResult[0];
	}
}
/** Runs `callback` each time a route handler of this request starts. */
function onRouteHandlerStart(context, callback) {
	addNonEnumerableProperty(context, ON_ROUTE_HANDLER_START, callback);
}
/**
* Wraps the route handlers so that each stores `c.req.routeIndex` when it starts. Hono 5 resets the
* index after `next()` (https://github.com/honojs/hono/pull/4424).
*
* Wraps only if more than one route handler matched. A single one is the handler that responds. Arity
* cannot tell if a handler calls `next()`: it does not count rest parameters or a default `next`.
* Returns `true` if it wrapped.
*
* Safe to call during the request: `compose` reads each handler only when it calls it.
*/
function wrapRouteHandlers(handlers, middlewareFlags) {
	if (middlewareFlags.filter((flag) => !flag).length < 2) return false;
	for (const [i, [pair]] of handlers.entries()) if (!middlewareFlags[i]) pair[0] = recordRouteHandlerIndex(pair[0]);
	return true;
}
function recordRouteHandlerIndex(handler) {
	if (Reflect.get(handler, RECORDS_ROUTE_HANDLER_INDEX)) return handler;
	const originalTraps = bugtrackOriginalTraps(handler);
	return new Proxy(handler, {
		apply(target, thisArg, args) {
			const [context] = args;
			addNonEnumerableProperty(context, ROUTE_HANDLER_INDEX, context.req.routeIndex);
			const onStart = Reflect.get(context, ON_ROUTE_HANDLER_START);
			if (typeof onStart === "function") onStart();
			return Reflect.apply(target, thisArg, args);
		},
		...originalTraps,
		get(target, prop, receiver) {
			if (prop === RECORDS_ROUTE_HANDLER_INDEX) return true;
			return originalTraps.get?.(target, prop, receiver);
		}
	});
}
function getRecordedRouteHandlerIndex(context) {
	const index = Reflect.get(context, ROUTE_HANDLER_INDEX);
	return typeof index === "number" ? index : void 0;
}
// src/integrations/hono/resolveRouteName.ts
/**
* Returns the path of the route that handles the request, or `undefined` if the request has no route.
* Not the last matched route: a catch-all registered later also matches.
*/
function resolveRouteName(context, routes, middlewareFlags) {
	const recordedIndex = getRecordedRouteHandlerIndex(context);
	const recorded = recordedIndex === void 0 ? void 0 : routes[recordedIndex];
	if (recorded) return recorded.path;
	const firstRouteHandler = routes.find((_route, i) => !middlewareFlags[i]);
	if (firstRouteHandler) return firstRouteHandler.path;
	for (let i = routes.length - 1; i >= 0; i--) {
		const route = routes[i];
		if (route && route.path !== "/*" && !isBugTrackMiddleware(route.handler)) return route.path;
	}
}
function isBugTrackMiddleware(handler) {
	return typeof handler === "function" && Boolean(Reflect.get(handler, "__BUGTRACK_HONO_MIDDLEWARE__"));
}
// src/integrations/hono/unwrapThrownValue.ts
/**
* Returns the value that a handler threw, so that `shouldHandleError` and the event get that value
* and not Hono's wrapper.
*
* Hono 5 wraps a thrown non-Error before its error handlers run:
* `new Error(typeof err === 'string' ? err : undefined, { cause: err })`.
* The wrapper has no marker, so it is found by its shape. A user error with the same shape is also unwrapped.
*/
function unwrapThrownValue(error) {
	if (!isError(error) || error.constructor !== Error || !("cause" in error)) return error;
	const { cause } = error;
	if (isError(cause)) return error;
	const wrapperMessage = typeof cause === "string" ? cause : "";
	return error.message === wrapperMessage ? cause : error;
}
// src/integrations/hono/middlewareHandlers.ts
/**
* Request handler for Hono framework.
*
* Returns a function that gives the route that names the request at the time of the call.
*/
function requestHandler(context, runtime) {
	const isolationScope = getCurrentIsolationScope();
	const getRoute = nameRequestAfterRoute(context, isolationScope, getActiveSpan());
	isolationScope.setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(hasFetchEvent(context) ? context.event.request : context.req.raw) });
	setConnInfoAttributes(context, runtime, isolationScope);
	return getRoute;
}
/**
* Names a request after the route of the app that another app passed it to
* (`app.all('*', c => innerApp.fetch(c.req.raw))`).
*
* Returns a function that gives the route that names the request at the time of the call.
*/
function passedRequestHandler(context) {
	const activeSpan = getActiveSpan();
	return nameRequestAfterRoute(context, getCurrentIsolationScope(), activeSpan && getRootSpan(activeSpan));
}
function nameRequestAfterRoute(context, isolationScope, span) {
	const matchedHandlers = getMatchedHandlers(context);
	const routes = matchedHandlers?.map(([[, route]]) => route) ?? context.req.matchedRoutes ?? [];
	const middlewareFlags = getMiddlewareFlags(routes);
	const getRoute = () => resolveRouteName(context, routes, middlewareFlags);
	const nameSpan = () => updateSpanRouteName(isolationScope, span, context, getRoute());
	nameSpan();
	if (!matchedHandlers || wrapRouteHandlers(matchedHandlers, middlewareFlags)) onRouteHandlerStart(context, nameSpan);
	return getRoute;
}
function getCurrentIsolationScope() {
	const defaultScope = getDefaultIsolationScope();
	const currentIsolationScope = getIsolationScope();
	return defaultScope === currentIsolationScope ? defaultScope : currentIsolationScope;
}
/**
* Adds HTTP connection info (client IP, port, transport, address type) from the runtime to the root
* (server) span and the isolation scope.
*
* Keeps attributes that the runtime SDK already set: it reads forwarding headers, while the runtime
* objects only know the socket peer, which can be a proxy.
*/
function setConnInfoAttributes(context, runtime, isolationScope) {
	const activeSpan = getActiveSpan();
	if (!activeSpan) return;
	const connInfo = readConnInfo(context, runtime);
	if (!connInfo) return;
	const { address, port, transport, addressType } = connInfo;
	const ipAddress = address && getClient()?.getDataCollectionOptions().userInfo ? address : void 0;
	const rootSpan = getRootSpan(activeSpan);
	const existingAttributes = spanToJSON(rootSpan).attributes ?? {};
	const writesClientAddress = ipAddress !== void 0 && existingAttributes[CLIENT_ADDRESS] === void 0;
	rootSpan.setAttributes(onlyNewAttributes({
		[CLIENT_PORT]: writesClientAddress ? port : void 0,
		[NETWORK_PEER_PORT]: port,
		[NETWORK_TRANSPORT]: transport,
		[NETWORK_TYPE]: addressType?.toLowerCase(),
		[CLIENT_ADDRESS]: ipAddress,
		[NETWORK_PEER_ADDRESS]: ipAddress
	}, existingAttributes));
	if (ipAddress) {
		const userIpAddress = getClientIPAddress(winterCGHeadersToDict(context.req.raw.headers)) || ipAddress;
		isolationScope.setUser({
			...isolationScope.getUser(),
			ip_address: userIpAddress
		});
	}
}
/** Keeps the defined attributes that are not on the span yet. */
function onlyNewAttributes(attributes, existingAttributes) {
	return Object.fromEntries(Object.entries(attributes).filter(([key, value]) => value !== void 0 && existingAttributes[key] === void 0));
}
/**
* Response handler for Hono framework
*/
function responseHandler(context, shouldHandleError) {
	captureContextError(context, shouldHandleError);
}
/**
* Captures an unhandled context error, gated by the user's `shouldHandleError` (or the default).
*
* A deduplicated middleware calls it directly to report the error of its own context — e.g. the inner
* context of an internal `.request()` whose route threw but whose failed response the outer handler
* swallowed.
*/
function captureContextError(context, shouldHandleError) {
	if (context.error) {
		const error = unwrapThrownValue(context.error);
		if ((shouldHandleError ?? defaultShouldHandleError)(error)) captureException(error, { mechanism: {
			handled: false,
			type: "auto.http.hono.context_error"
		} });
	}
}
function updateSpanRouteName(isolationScope, activeSpan, context, route) {
	if (route === void 0) return;
	const routeName = `${context.req.method} ${route}`;
	if (activeSpan) {
		activeSpan.updateName(routeName);
		const rootSpan = getRootSpan(activeSpan);
		updateSpanName(rootSpan, routeName);
		INTERNAL_setSegmentNameSourceIfSegment(rootSpan, "route");
		rootSpan.setAttribute(HTTP_ROUTE, route);
	}
	isolationScope.setTransactionName(routeName);
}
// src/integrations/hono/createHonoMiddleware.ts
const HONO_REQUEST_HANDLED = Symbol.for("bugtrack.hono.requestHandled");
const HONO_SHOULD_HANDLE_ERROR = Symbol.for("bugtrack.hono.shouldHandleError");
const HONO_REQUEST_OWNER = Symbol.for("bugtrack.hono.requestOwner");
/**
* The object that carries the per-request dedup/config markers.
*
* Prefer the per-request isolation scope over the Hono `Context`, so the request is treated as one
* even when several BugTrack middlewares run for it:
* - a mounted sub-app that carries its own auto-registered middleware (same context, same scope),
* - an internal `app.request()` dispatch, which runs in a *new* Hono context but the *same*
*   isolation scope (so it must not re-record the transaction name or overwrite the request data),
* - a manual `bugtrack()` middleware registered alongside the auto-instrumentation.
*
* When there is no per-request isolation scope (the default scope), fall back to the context so that
* at least same-context duplicates are still deduplicated.
*/
function getRequestScope(context) {
	const isolationScope = getIsolationScope();
	return isolationScope === getDefaultIsolationScope() ? context : isolationScope;
}
/**
* Builds the core BugTrack request/response Hono middleware: it names the transaction, records the
* request, and captures unhandled context errors around `next()`.
*
* Idempotent per request (see {@link getRequestScope}), so duplicate registrations — a manual
* `bugtrack()` alongside the auto-instrumentation, mounted sub-apps, internal `.request()` dispatches —
* are all safe and run the handling exactly once.
*
* A user-provided `shouldHandleError` still takes effect even when the middleware carrying it is
* deduplicated behind the auto-instrumentation (which is prepended first, per request, from the
* `Context` constructor hook): the deduplicated middleware records its callback on the request scope, and the
* middleware that actually runs `responseHandler` uses it in preference to its own default.
*/
function createHonoRequestMiddleware(options) {
	const middleware = async (context, next) => {
		const scope = getRequestScope(context);
		const shouldHandleError = options.resolveShouldHandleError ? options.resolveShouldHandleError(context) : options.shouldHandleError;
		if (shouldHandleError) addNonEnumerableProperty(scope, HONO_SHOULD_HANDLE_ERROR, shouldHandleError);
		if (scope[HONO_REQUEST_HANDLED]) {
			const owner = scope[HONO_REQUEST_OWNER];
			const namesRequest = owner && owner.request === context.req.raw && owner.getRoute() === "/*";
			if (namesRequest) addNonEnumerableProperty(scope, HONO_REQUEST_OWNER, {
				request: context.req.raw,
				getRoute: passedRequestHandler(context)
			});
			try {
				await next();
			} finally {
				if (namesRequest) addNonEnumerableProperty(scope, HONO_REQUEST_OWNER, owner);
			}
			captureContextError(context, scope[HONO_SHOULD_HANDLE_ERROR] ?? shouldHandleError);
			return;
		}
		addNonEnumerableProperty(scope, HONO_REQUEST_HANDLED, true);
		try {
			const getRoute = requestHandler(context, options.runtime);
			addNonEnumerableProperty(scope, HONO_REQUEST_OWNER, {
				request: context.req.raw,
				getRoute
			});
			await next();
			responseHandler(context, scope[HONO_SHOULD_HANDLE_ERROR] ?? shouldHandleError);
		} finally {
			addNonEnumerableProperty(scope, HONO_REQUEST_HANDLED, void 0);
			addNonEnumerableProperty(scope, HONO_SHOULD_HANDLE_ERROR, void 0);
			addNonEnumerableProperty(scope, HONO_REQUEST_OWNER, void 0);
		}
	};
	addNonEnumerableProperty(middleware, BUGTRACK_HONO_MIDDLEWARE, true);
	return middleware;
}
export { openTelemetryIntegration as A, getSqlQueryAttributes as C, sanitizeSqlQuery as D, isIdentifierChar as E, setHttpServerSpanRouteAttribute as M, toSqlDialect as O, getLowCardinalitySqlSpanName as S, getSqlSpanName as T, _reconstructQuery as _, applyPatches as a, setMysqlReturnedRows as b, wrapMiddlewareWithSpan as c, BUGTRACK_MIDDLEWARE_SPAN as d, INTERNAL_REQUEST_ORIGIN as f, _isPostgresJsWrapperSpan as g, _getConnectionAttributes as h, applyHonoPatches as i, setAsyncLocalStorageAsyncContextStrategy as j, getOtlpTracesEndpoint as k, extractPathname as l, _buildConnectionContext as m, isMatchedHandlerList as n, earlyPatchHono as o, vercelCronsIntegration as p, wrapRouteHandlers as r, getMiddlewareFlags as s, createHonoRequestMiddleware as t, isInternalRequestSpanActive as u, _wrapQuerySettlement as v, getSqlQuerySummary as w, setReturnedRows as x, instrumentPostgresJsSql as y };

//# sourceMappingURL=exports.js.map