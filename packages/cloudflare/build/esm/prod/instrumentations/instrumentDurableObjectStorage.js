import { BUGTRACK_OP, BUGTRACK_ORIGIN, DB_OPERATION_NAME, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { DB } from "@bugtrack/conventions/op";
import { getClient, isThenable, startSpan } from "@bugtrack/core";
import { getStorageKeys, targetsCloudflareInternalKey } from "../utils/internalStorageKey.js";
import { hideBugTrackKeysFromList, hideBugTrackKeysFromTransaction } from "../utils/bugtrackStorageKeys.js";
import { storeSpanContext } from "../utils/traceLinks.js";
import { instrumentDurableObjectSyncKvStorage } from "./instrumentDurableObjectSyncKvStorage.js";
import { instrumentSqlStorage } from "./instrumentSqlStorage.js";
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
		if (prop === "kv" && original != null && "get" in original && "put" in original) return instrumentDurableObjectSyncKvStorage(original);
		if (prop === "sql" && original != null && "databaseSize" in original && "exec" in original) return instrumentSqlStorage(original);
		if (typeof original !== "function") return original;
		if (prop === "transaction") return (closure) => target.transaction((txn) => closure(hideBugTrackKeysFromTransaction(txn)));
		if (prop === "list") original = hideBugTrackKeysFromList(original);
		const methodName = prop;
		if (!STORAGE_METHODS_TO_INSTRUMENT.includes(methodName)) return original.bind(target);
		return function(...args) {
			const allowlist = (getClient()?.getOptions())?.durableObjectStorageSpanAllowlist;
			const keys = getStorageKeys(methodName, args);
			if (keys && keys.length > 0 && keys.every((key) => targetsCloudflareInternalKey(key, allowlist))) return original.apply(target, args);
			return startSpan({
				name: `durable_object_storage_${methodName}`,
				attributes: {
					[BUGTRACK_OP]: DB,
					[BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object",
					[DB_SYSTEM_NAME]: "cloudflare.durable_object.storage",
					[DB_OPERATION_NAME]: methodName
				}
			}, () => {
				const teardown = async () => {
					if (methodName === "setAlarm") storeSpanContext(target, "alarm");
				};
				const result = original.apply(target, args);
				if (!isThenable(result)) {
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
export { instrumentDurableObjectStorage };

//# sourceMappingURL=instrumentDurableObjectStorage.js.map