let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_internalStorageKey = require("../utils/internalStorageKey.js");
const require_bugtrackStorageKeys = require("../utils/bugtrackStorageKeys.js");
const require_traceLinks = require("../utils/traceLinks.js");
const require_instrumentDurableObjectSyncKvStorage = require("./instrumentDurableObjectSyncKvStorage.js");
const require_instrumentSqlStorage = require("./instrumentSqlStorage.js");
// src/instrumentations/instrumentDurableObjectStorage.ts
const STORAGE_METHODS_TO_INSTRUMENT = [
	"get",
	"put",
	"delete",
	"list",
	"setAlarm",
	"getAlarm",
	"deleteAlarm"
];
/**
* Instruments DurableObjectStorage methods with BugTrack spans.
*
* Wraps the following async methods:
* - get, put, delete, list (KV API)
* - setAlarm, getAlarm, deleteAlarm (Alarm API)
*
* When setAlarm is called, it also stores the current span context so that when
* the alarm fires later, it can link back to the trace that called setAlarm.
*
* Entries that the SDK itself stores are left out of every list operation.
*
* @param storage - The DurableObjectStorage instance to instrument
* @param waitUntil - Optional waitUntil function to defer span context storage
* @returns An instrumented DurableObjectStorage instance
*/
function instrumentDurableObjectStorage(storage, waitUntil) {
	return new Proxy(storage, { get(target, prop, _receiver) {
		let original = Reflect.get(target, prop, target);
		if (prop === "kv" && original != null && "get" in original && "put" in original) return require_instrumentDurableObjectSyncKvStorage.instrumentDurableObjectSyncKvStorage(original);
		if (prop === "sql" && original != null && "databaseSize" in original && "exec" in original) return require_instrumentSqlStorage.instrumentSqlStorage(original);
		if (typeof original !== "function") return original;
		if (prop === "transaction") return (closure) => target.transaction((txn) => closure(require_bugtrackStorageKeys.hideBugTrackKeysFromTransaction(txn)));
		if (prop === "list") original = require_bugtrackStorageKeys.hideBugTrackKeysFromList(original);
		const methodName = prop;
		if (!STORAGE_METHODS_TO_INSTRUMENT.includes(methodName)) return original.bind(target);
		return function(...args) {
			const allowlist = ((0, _bugtrack_core.getClient)()?.getOptions())?.durableObjectStorageSpanAllowlist;
			const keys = require_internalStorageKey.getStorageKeys(methodName, args);
			if (keys && keys.length > 0 && keys.every((key) => require_internalStorageKey.targetsCloudflareInternalKey(key, allowlist))) return original.apply(target, args);
			return (0, _bugtrack_core.startSpan)({
				name: `durable_object_storage_${methodName}`,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.DB,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object",
					[_bugtrack_conventions_attributes.DB_SYSTEM_NAME]: "cloudflare.durable_object.storage",
					[_bugtrack_conventions_attributes.DB_OPERATION_NAME]: methodName
				}
			}, () => {
				const teardown = async () => {
					if (methodName === "setAlarm") require_traceLinks.storeSpanContext(target, "alarm");
				};
				const result = original.apply(target, args);
				if (!(0, _bugtrack_core.isThenable)(result)) {
					waitUntil?.(teardown());
					return result;
				}
				return result.then((res) => {
					waitUntil?.(teardown());
					return res;
				}, (e) => {
					throw e;
				});
			});
		};
	} });
}
exports.instrumentDurableObjectStorage = instrumentDurableObjectStorage;

//# sourceMappingURL=instrumentDurableObjectStorage.js.map