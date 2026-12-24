let _bugtrack_core = require("@bugtrack/core");
// src/utils/internalSqlQuery.ts
/**
* Cloudflare frameworks that build on Durable Objects (`agents`, `partyserver`, ...) manage their
* own internal SQLite tables, all namespaced with a `cf_` prefix — e.g. `cf_agents_schedules`,
* `cf_agent_state`, `cf_ai_chat_stream_chunks`. Queries against them (schedule polling, chat-stream
* persistence, state bookkeeping) are framework implementation details that otherwise flood traces
* with dozens of zero-signal `db.query` spans per request. The exact set of tables even varies
* between framework versions, so we match the reserved prefix rather than an enumerated list.
*
* The `cf_` prefix is a reserved convention for framework-managed tables, so user tables should not
* use it. The same goes for `pi_`: the `PiHarness` of `agents` keeps the state of pi-durable in
* tables with that prefix, and one run writes close to 200 statements. In case a user table does
* collide with a prefix, the `durableObjectSqlSpanAllowlist` option lets them opt those tables back
* into instrumentation.
*
* The check operates on the query summary produced by `getSqlQuerySummary` (`{operation} {table} ...`,
* the same value used as the span name), so table targets are already isolated from the rest of the
* query. The one exception is `CREATE INDEX`: its summary carries the index name, not the indexed
* table (upstream OTel convention), so the `cf_` target only appears in the ON clause of the full
* statement, which `queryText` is needed for.
*/
function targetsCloudflareInternalTable(querySummary, allowlist, queryText) {
	if (!querySummary) return false;
	const indexedTable = queryText ? CREATE_INDEX_TABLE_RE.exec(queryText)?.groups?.["table"] : void 0;
	if (indexedTable) return isCloudflareInternalTable(indexedTable, allowlist);
	const [, ...tables] = querySummary.split(" ");
	return tables.some((table) => isCloudflareInternalTable(table, allowlist));
}
/**
* Returns `false` when the raw `query` has no word that starts with `cf_` or `pi_`, so it cannot
* target a Cloudflare internal table. Needs no sanitizing, which makes it cheap enough to run on
* every query.
*/
function mayTargetCloudflareInternalTable(query) {
	return INTERNAL_PREFIX_RE.test(query);
}
const INTERNAL_TABLE_PREFIXES = ["cf_", "pi_"];
const INTERNAL_PREFIX_RE = /\b(?:cf|pi)_/i;
const CREATE_INDEX_TABLE_RE = /^\s*CREATE\s+(?:UNIQUE\s+)?INDEX(?:\s+IF\s+(?:NOT\s+)?EXISTS)?\s+[^\s(,;)]+\s+ON\s+(?<table>[^\s(,;)]+)/i;
function isCloudflareInternalTable(table, allowlist) {
	const name = table.toLowerCase();
	if (!INTERNAL_TABLE_PREFIXES.some((prefix) => name.startsWith(prefix))) return false;
	return !allowlist?.length || !(0, _bugtrack_core.stringMatchesSomePattern)(table, allowlist, true);
}
exports.mayTargetCloudflareInternalTable = mayTargetCloudflareInternalTable;
exports.targetsCloudflareInternalTable = targetsCloudflareInternalTable;

//# sourceMappingURL=internalSqlQuery.js.map