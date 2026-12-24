import { GLOBAL_OBJ, debug, flush, getAsyncContextStrategy, getClient, getMainCarrier } from "@bugtrack/core";
import { vercelWaitUntil } from "@bugtrack/core/server";
import { DEBUG_BUILD } from "../debug-build.js";
// src/common/utils/responseEnd.ts
/**
* Flushes pending BugTrack events with a 2 second timeout and in a way that cannot create unhandled promise rejections.
*/
async function flushSafelyWithTimeout() {
	try {
		DEBUG_BUILD && debug.log("Flushing events...");
		await flush(2e3);
		DEBUG_BUILD && debug.log("Done flushing events");
	} catch (e) {
		DEBUG_BUILD && debug.log("Error while flushing events:\n", e);
	}
}
/**
* Uses platform-specific waitUntil function to wait for the provided task to complete without blocking.
*/
function waitUntil(task) {
	if (isCloudflareWaitUntilAvailable()) {
		cloudflareWaitUntil(task);
		return;
	}
	vercelWaitUntil(task);
}
/**
* Gets the Cloudflare context from the global object.
* Relevant to opennext
* https://github.com/opennextjs/opennextjs-cloudflare/blob/b53a046bd5c30e94a42e36b67747cefbf7785f9a/packages/cloudflare/src/cli/templates/init.ts#L17
*/
function _getOpenNextCloudflareContext() {
	return GLOBAL_OBJ[Symbol.for("__cloudflare-context__")]?.ctx;
}
/**
* Function that delays closing of a Cloudflare lambda until the provided promise is resolved.
*/
function cloudflareWaitUntil(task) {
	_getOpenNextCloudflareContext()?.waitUntil(task);
}
/**
* Checks if the Cloudflare waitUntil function is available globally.
*/
function isCloudflareWaitUntilAvailable() {
	return typeof _getOpenNextCloudflareContext()?.waitUntil === "function";
}
/**
* Marks the async context strategy that `withBugTrack` of `@bugtrack/nextjs/cloudflare` installed. The mark is on the
* strategy in the global carrier, because the Worker entry and the server build of Next.js each bundle their own copy
* of `@bugtrack/nextjs`.
*/
function markAsyncContextOwnedByNextjsCloudflare() {
	getAsyncContextStrategy(getMainCarrier())._bugtrackNextjsCloudflare = true;
}
/**
* Whether `withBugTrack` of `@bugtrack/nextjs/cloudflare` set up the async context of this Worker, also outside a request.
*/
function isAsyncContextOwnedByNextjsCloudflare() {
	return !!getAsyncContextStrategy(getMainCarrier())._bugtrackNextjsCloudflare;
}
/**
* Whether `withBugTrack` of `@bugtrack/nextjs/cloudflare` set up the async context of this Worker, or a request of
* `withBugTrack` from `@bugtrack/cloudflare` runs. A client of `init` would then replace its async context strategy while
* a request runs (#24603).
*/
function isAsyncContextOwnedByCloudflare() {
	const strategy = getAsyncContextStrategy(getMainCarrier());
	const asyncLocalStorage = strategy.getTracingChannelBinding?.()?.asyncLocalStorage;
	return isAsyncContextOwnedByNextjsCloudflare() || !strategy.withActiveSpan && asyncLocalStorage?.getStore() !== void 0 && GLOBAL_OBJ.navigator?.userAgent === "Cloudflare-Workers";
}
/**
* Sets the build release of `withBugTrackConfig` on the current client if it has none, and stores it for the clients
* that `withBugTrack` of `@bugtrack/nextjs/cloudflare` creates later. Only code that Next.js compiles can read it.
*/
function setCloudflareWorkerRelease(release) {
	var _ref;
	(_ref = GLOBAL_OBJ)._bugtrackRelease ?? (_ref._bugtrackRelease = release);
	const options = getClient()?.getOptions();
	if (options && !options.release) options.release = release;
}
export { cloudflareWaitUntil, flushSafelyWithTimeout, isAsyncContextOwnedByCloudflare, isAsyncContextOwnedByNextjsCloudflare, isCloudflareWaitUntilAvailable, markAsyncContextOwnedByNextjsCloudflare, setCloudflareWorkerRelease, waitUntil };

//# sourceMappingURL=responseEnd.js.map