import { BUGTRACK_OP, BUGTRACK_ORIGIN, DB_OPERATION_NAME, DB_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { DB } from "@bugtrack/conventions/op";
import { startSpan } from "@bugtrack/core";
import { hideBugTrackKeysFromSyncList } from "../utils/bugtrackStorageKeys.js";
// src/instrumentations/instrumentDurableObjectSyncKvStorage.ts
const SYNC_KV_METHODS_TO_INSTRUMENT = [
	"get",
	"put",
	"delete",
	"list"
];
function instrumentDurableObjectSyncKvStorage(syncKv) {
	return new Proxy(syncKv, { get(target, prop, _receiver) {
		let original = Reflect.get(target, prop, target);
		if (typeof original !== "function") return original;
		if (prop === "list") original = hideBugTrackKeysFromSyncList(original);
		const methodName = prop;
		if (!SYNC_KV_METHODS_TO_INSTRUMENT.includes(methodName)) return original.bind(target);
		return function(...args) {
			return startSpan({
				name: `durable_object_storage_kv_${methodName}`,
				attributes: {
					[BUGTRACK_OP]: DB,
					[BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object",
					[DB_SYSTEM_NAME]: "cloudflare-durable-object-sql",
					[DB_OPERATION_NAME]: methodName
				}
			}, () => {
				return original.apply(target, args);
			});
		};
	} });
}
export { instrumentDurableObjectSyncKvStorage };

//# sourceMappingURL=instrumentDurableObjectSyncKvStorage.js.map