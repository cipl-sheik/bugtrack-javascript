let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("./debug-build.js");
// src/flush.ts
const flushLockRegistries = /* @__PURE__ */ new WeakMap();
/**
* Returns the original (un-instrumented) waitUntil function for a context.
* This should be used when calling waitUntil with flushAndDispose to avoid deadlock.
*
* The flush lock mechanism wraps context.waitUntil to track pending tasks.
* If we call waitUntil(flushAndDispose(client)) through the instrumented version,
* it creates a deadlock because:
* 1. The instrumented waitUntil acquires the flush lock
* 2. flushAndDispose calls client.flush() which waits for the lock to be released
* 3. The lock won't be released until the waitUntil promise completes
* 4. The waitUntil promise won't complete until flush() returns
*
* By using the original waitUntil for flush operations, we bypass this issue.
*/
function getOriginalWaitUntil(context) {
	const currentWaitUntil = context.waitUntil;
	return flushLockRegistries.get(currentWaitUntil)?.originalWaitUntil ?? currentWaitUntil;
}
/**
* Enhances the given execution context by wrapping its `waitUntil` method with a proxy
* to monitor pending tasks, and provides a flusher function to ensure all tasks
* have been completed before executing any subsequent logic.
*
* @param {ExecutionContext} context - The execution context to be enhanced. If no context is provided, the function returns undefined.
* @return {FlushLock} Returns a flusher function if a valid context is provided, otherwise undefined.
*/
function makeFlushLock(context) {
	const registry = getOrCreateFlushLockRegistry(context);
	let resolveAllDone = () => void 0;
	const allDone = new Promise((res) => {
		resolveAllDone = res;
	});
	let pending = 0;
	const lock = {
		ready: allDone,
		acquire: () => {
			pending++;
		},
		release: () => {
			if (--pending === 0) {
				registry.locks.delete(lock);
				resolveAllDone();
			}
		},
		finalize: () => {
			if (pending === 0) {
				registry.locks.delete(lock);
				resolveAllDone();
			}
			return allDone;
		}
	};
	registry.locks.add(lock);
	return Object.freeze(lock);
}
function getOrCreateFlushLockRegistry(context) {
	const waitUntil = context.waitUntil;
	const existingRegistry = flushLockRegistries.get(waitUntil);
	if (existingRegistry) return existingRegistry;
	const originalWaitUntil = context.waitUntil.bind(context);
	const registry = {
		locks: /* @__PURE__ */ new Set(),
		originalWaitUntil
	};
	const instrumentedWaitUntil = (promise) => {
		const locks = [...registry.locks];
		for (const lock of locks) lock.acquire();
		return originalWaitUntil(promise.finally(() => {
			for (const lock of locks) lock.release();
		}));
	};
	flushLockRegistries.set(instrumentedWaitUntil, registry);
	context.waitUntil = instrumentedWaitUntil;
	return registry;
}
/**
* Flushes the client and then disposes of it to allow garbage collection.
* This should be called at the end of each request to prevent memory leaks.
* Cached clients (`cacheClient`) are reused across invocations, so
* they are flushed but not disposed.
*
* This function never rejects. On Workers, a rejected promise passed to
* `ctx.waitUntil` marks the whole invocation as `outcome: exception` even when
* the handler itself completed successfully. Since flush/dispose is internal
* SDK housekeeping, a failure here must not fail the user's invocation.
*
* @param client - The CloudflareClient instance to flush and dispose
* @param timeout - Timeout in milliseconds for the flush operation
* @returns A promise that resolves when flush and dispose are complete
*/
async function flushAndDispose(client, timeout = 2e3) {
	try {
		if (!client) {
			await (0, _bugtrack_core.flush)(timeout);
			return;
		}
		await client.flush(timeout);
	} catch (e) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Failed to flush client", e);
	} finally {
		if (!client?.isCachedClient) try {
			client?.dispose();
		} catch (e) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Failed to dispose client", e);
		}
	}
}
exports.flushAndDispose = flushAndDispose;
exports.getOriginalWaitUntil = getOriginalWaitUntil;
exports.makeFlushLock = makeFlushLock;

//# sourceMappingURL=flush.js.map