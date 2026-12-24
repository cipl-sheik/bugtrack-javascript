let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../common/debug-build.js");
// src/server/prepareSafeIdGeneratorContext.ts
const NEXT_WORK_UNIT_ASYNC_STORAGE_KEY_PREFIX = "@next/work-unit-async-storage@";
/**
* Prepares the global object to generate safe random IDs in cache components contexts
* See: https://github.com/bugtrack/bugtrack-javascript/blob/ceb003c15973c2d8f437dfb7025eedffbc8bc8b0/packages/core/src/utils/propagationContext.ts#L1
*/
function prepareSafeIdGeneratorContext() {
	const sym = Symbol.for("__BUGTRACK_SAFE_RANDOM_ID_WRAPPER__");
	const globalWithSymbol = _bugtrack_core.GLOBAL_OBJ;
	let workUnitAsyncStorage = getNextWorkUnitAsyncStorage();
	const initialSnapshot = getAsyncLocalStorageSnapshot();
	if (!initialSnapshot && !workUnitAsyncStorage) return;
	let cachedSnapshot = initialSnapshot;
	globalWithSymbol[sym] = (callback) => {
		if (workUnitAsyncStorage) return workUnitAsyncStorage.exit(callback);
		if (!cachedSnapshot) return callback();
		try {
			return cachedSnapshot(callback);
		} catch (error) {
			if (!isAsyncLocalStorageError(error)) throw error;
			workUnitAsyncStorage = getNextWorkUnitAsyncStorage();
			if (workUnitAsyncStorage) return workUnitAsyncStorage.exit(callback);
			const freshSnapshot = getAsyncLocalStorageSnapshot();
			if (!freshSnapshot) return callback();
			cachedSnapshot = freshSnapshot;
			try {
				return cachedSnapshot(callback);
			} catch (retryError) {
				if (!isAsyncLocalStorageError(retryError)) throw retryError;
				return callback();
			}
		}
	};
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[@bugtrack/nextjs] Prepared safe random ID generator context");
}
function getNextWorkUnitAsyncStorage() {
	const globalWithStorages = _bugtrack_core.GLOBAL_OBJ;
	for (const key of Object.getOwnPropertySymbols(globalWithStorages)) {
		if (!key.description?.startsWith(NEXT_WORK_UNIT_ASYNC_STORAGE_KEY_PREFIX)) continue;
		const storage = globalWithStorages[key];
		if (typeof storage?.exit !== "function") continue;
		try {
			storage.exit(() => void 0);
			return storage;
		} catch {}
	}
}
function getAsyncLocalStorage() {
	if (typeof AsyncLocalStorage !== "undefined") return AsyncLocalStorage;
	if ("getBuiltinModule" in process && typeof process.getBuiltinModule === "function") {
		const { AsyncLocalStorage } = process.getBuiltinModule("async_hooks") ?? {};
		return AsyncLocalStorage;
	}
}
function getAsyncLocalStorageSnapshot() {
	const als = getAsyncLocalStorage();
	if (!als || typeof als.snapshot !== "function") {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[@bugtrack/nextjs] No AsyncLocalStorage found in the runtime or AsyncLocalStorage.snapshot() is not available, skipping safe random ID generator context preparation, you may see some errors with cache components.");
		return;
	}
	return als.snapshot();
}
function isAsyncLocalStorageError(error) {
	return error instanceof Error && error.message.includes("AsyncLocalStorage");
}
exports.prepareSafeIdGeneratorContext = prepareSafeIdGeneratorContext;

//# sourceMappingURL=prepareSafeIdGeneratorContext.js.map