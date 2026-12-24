let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_internalSqlQuery = require("../utils/internalSqlQuery.js");
// src/instrumentations/instrumentSqlStorage.ts
const SPAN_ATTRIBUTES = {
	[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.DB_QUERY,
	[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object_sql",
	[_bugtrack_conventions_attributes.DB_SYSTEM_NAME]: "cloudflare-durable-object-sql",
	[_bugtrack_conventions_attributes.DB_OPERATION_NAME]: "exec"
};
/**
* Instruments the Durable Object SqlStorage `exec` method with BugTrack spans.
*
* @param sql - The SqlStorage instance to instrument
* @returns An instrumented SqlStorage instance
*/
function instrumentSqlStorage(sql) {
	return new Proxy(sql, { get(target, prop, _receiver) {
		const original = Reflect.get(target, prop, target);
		if (prop !== "exec" || typeof original !== "function") return original;
		return function(...args) {
			const callOriginal = () => original.apply(target, args);
			const [query, ...bindings] = args;
			if (childSpanWillNotBeRecorded() && !require_internalSqlQuery.mayTargetCloudflareInternalTable(query)) return (0, _bugtrack_core.startSpan)({
				name: "exec",
				attributes: SPAN_ATTRIBUTES
			}, callOriginal);
			const sanitizedQuery = (0, _bugtrack_server_utils.sanitizeSqlQuery)(query);
			const querySummary = (0, _bugtrack_server_utils.getSqlQuerySummary)(sanitizedQuery);
			const allowlist = ((0, _bugtrack_core.getClient)()?.getOptions())?.durableObjectSqlSpanAllowlist;
			if (require_internalSqlQuery.targetsCloudflareInternalTable(querySummary, allowlist, sanitizedQuery)) return callOriginal();
			return (0, _bugtrack_core.startSpan)({
				name: querySummary || sanitizedQuery,
				attributes: {
					...SPAN_ATTRIBUTES,
					[_bugtrack_conventions_attributes.DB_QUERY_TEXT]: sanitizedQuery,
					[_bugtrack_conventions_attributes.DB_QUERY_SUMMARY]: querySummary,
					[_bugtrack_conventions_attributes.CLOUDFLARE_DURABLE_OBJECT_QUERY_BINDINGS]: bindings.length
				}
			}, callOriginal);
		};
	} });
}
/**
* Returns `true` when `startSpan` creates a non-recording span: spans are disabled, or the active span
* is not sampled. Must agree with `createChildOrRootSpan` and `_startChildSpan` in `@bugtrack/core`.
*/
function childSpanWillNotBeRecorded() {
	if (!(0, _bugtrack_core.hasSpansEnabled)()) return true;
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	return !!activeSpan && !(0, _bugtrack_core.spanIsSampled)(activeSpan);
}
exports.instrumentSqlStorage = instrumentSqlStorage;

//# sourceMappingURL=instrumentSqlStorage.js.map