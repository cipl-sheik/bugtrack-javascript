const require_types = require("../instrumentations/agents/types.js");
// src/utils/bugtrackStorageKeys.ts
/**
* Every entry the SDK writes to the storage of a Durable Object. User code shares that key space, so
* these must not show up when it lists its own entries.
*/
const BUGTRACK_STORAGE_KEYS = [require("./traceLinks.js").getTraceLinkKey("alarm"), require_types.AGENT_CONVERSATION_ID_STORAGE_KEY];
/** The runtime rejects a `limit` that does not fit into a signed 32-bit integer. */
const MAX_LIST_LIMIT = 2 ** 31 - 1;
/** The global `Iterator` is not available in every supported runtime. */
const ITERATOR_PROTOTYPE = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
function hideBugTrackKeysFromList(list) {
	return async function(options) {
		const entries = await Reflect.apply(list, this, [widenLimit(options)]);
		for (const key of BUGTRACK_STORAGE_KEYS) entries.delete(key);
		const limit = getLimit(options);
		if (entries.size > limit) for (const key of [...entries.keys()].slice(limit)) entries.delete(key);
		return entries;
	};
}
function hideBugTrackKeysFromSyncList(list) {
	return function(options) {
		return withoutBugTrackEntries(Reflect.apply(list, this, [widenLimit(options)]), getLimit(options));
	};
}
function hideBugTrackKeysFromTransaction(transaction) {
	return new Proxy(transaction, { get(target, prop) {
		const original = Reflect.get(target, prop, target);
		if (typeof original !== "function") return original;
		const method = original;
		return prop === "list" ? hideBugTrackKeysFromList(method).bind(target) : method.bind(target);
	} });
}
/**
* This is not a generator, because `break` and destructuring close a generator for good. The native
* iterator can be resumed afterwards.
*/
function withoutBugTrackEntries(entries, limit) {
	const iterator = entries[Symbol.iterator]();
	let remaining = limit;
	return Object.assign(Object.create(ITERATOR_PROTOTYPE), { next() {
		let result = iterator.next();
		while (!result.done && (remaining < 1 || BUGTRACK_STORAGE_KEYS.includes(result.value[0]))) result = iterator.next();
		remaining--;
		return result;
	} });
}
/** Returns `Infinity` without a usable limit. The runtime gets an invalid limit unchanged and rejects it. */
function getLimit(options) {
	const limit = Number(options?.limit);
	return limit >= 1 ? limit : 1e400;
}
/**
* Raises the limit by the number of SDK entries the list can contain. Without this, a hidden entry
* would take the place of a user entry.
*/
function widenLimit(options) {
	const prefix = options?.prefix ?? "";
	const hiddenCount = BUGTRACK_STORAGE_KEYS.filter((key) => key.startsWith(prefix)).length;
	const limit = getLimit(options) + hiddenCount;
	if (!options || !hiddenCount || limit > MAX_LIST_LIMIT) return options;
	return Object.create(options, { limit: {
		value: limit,
		enumerable: true
	} });
}
exports.hideBugTrackKeysFromList = hideBugTrackKeysFromList;
exports.hideBugTrackKeysFromSyncList = hideBugTrackKeysFromSyncList;
exports.hideBugTrackKeysFromTransaction = hideBugTrackKeysFromTransaction;

//# sourceMappingURL=bugtrackStorageKeys.js.map