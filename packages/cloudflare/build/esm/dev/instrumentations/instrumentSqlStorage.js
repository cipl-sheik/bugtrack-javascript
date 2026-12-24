import { BUGTRACK_OP, BUGTRACK_ORIGIN, CLOUDFLARE_DURABLE_OBJECT_QUERY_BINDINGS, DB_OPERATION_NAME, DB_QUERY_SUMMARY, DB_QUERY_TEXT, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { DB_QUERY } from "@bugtrack/conventions/op";
import { getActiveSpan, getClient, hasSpansEnabled, spanIsSampled, startSpan } from "@bugtrack/core";
import { getSqlQuerySummary, sanitizeSqlQuery } from "@bugtrack/server-utils";
import { mayTargetCloudflareInternalTable, targetsCloudflareInternalTable } from "../utils/internalSqlQuery.js";
// src/instrumentations/instrumentSqlStorage.ts
const SPAN_ATTRIBUTES = {
	[BUGTRACK_OP]: DB_QUERY,
	[BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object_sql",
	[DB_SYSTEM_NAME]: "cloudflare-durable-object-sql",
	[DB_OPERATION_NAME]: "exec"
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
			if (childSpanWillNotBeRecorded() && !mayTargetCloudflareInternalTable(query)) return startSpan({
				name: "exec",
				attributes: SPAN_ATTRIBUTES
			}, callOriginal);
			const sanitizedQuery = sanitizeSqlQuery(query);
			const querySummary = getSqlQuerySummary(sanitizedQuery);
			const allowlist = (getClient()?.getOptions())?.durableObjectSqlSpanAllowlist;
			if (targetsCloudflareInternalTable(querySummary, allowlist, sanitizedQuery)) return callOriginal();
			return startSpan({
				name: querySummary || sanitizedQuery,
				attributes: {
					...SPAN_ATTRIBUTES,
					[DB_QUERY_TEXT]: sanitizedQuery,
					[DB_QUERY_SUMMARY]: querySummary,
					[CLOUDFLARE_DURABLE_OBJECT_QUERY_BINDINGS]: bindings.length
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
	if (!hasSpansEnabled()) return true;
	const activeSpan = getActiveSpan();
	return !!activeSpan && !spanIsSampled(activeSpan);
}
export { instrumentSqlStorage };

//# sourceMappingURL=instrumentSqlStorage.js.map