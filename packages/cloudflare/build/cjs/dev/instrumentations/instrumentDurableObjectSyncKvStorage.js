let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_bugtrackStorageKeys = require("../utils/bugtrackStorageKeys.js");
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
		if (prop === "list") original = require_bugtrackStorageKeys.hideBugTrackKeysFromSyncList(original);
		const methodName = prop;
		if (!SYNC_KV_METHODS_TO_INSTRUMENT.includes(methodName)) return original.bind(target);
		return function(...args) {
			return (0, _bugtrack_core.startSpan)({
				name: `durable_object_storage_kv_${methodName}`,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.DB,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.db.cloudflare.durable_object",
					[_bugtrack_conventions_attributes.DB_SYSTEM_NAME]: "cloudflare-durable-object-sql",
					[_bugtrack_conventions_attributes.DB_OPERATION_NAME]: methodName
				}
			}, () => {
				return original.apply(target, args);
			});
		};
	} });
}
exports.instrumentDurableObjectSyncKvStorage = instrumentDurableObjectSyncKvStorage;

//# sourceMappingURL=instrumentDurableObjectSyncKvStorage.js.map