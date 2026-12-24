let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("../debug-build.js");
// src/common/utils/responseEnd.ts
/**
* Flushes pending BugTrack events with a 2 second timeout and in a way that cannot create unhandled promise rejections.
*/
async function flushSafelyWithTimeout() {
	try {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Flushing events...");
		await (0, _bugtrack_core.flush)(2e3);
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Done flushing events");
	} catch (e) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Error while flushing events:\n", e);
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
	(0, _bugtrack_core_server.vercelWaitUntil)(task);
}
/**
* Gets the Cloudflare context from the global object.
* Relevant to opennext
* https://github.com/opennextjs/opennextjs-cloudflare/blob/b53a046bd5c30e94a42e36b67747cefbf7785f9a/packages/cloudflare/src/cli/templates/init.ts#L17
*/
function _getOpenNextCloudflareContext() {
	return _bugtrack_core.GLOBAL_OBJ[Symbol.for("__cloudflare-context__")]?.ctx;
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
	(0, _bugtrack_core.getAsyncContextStrategy)((0, _bugtrack_core.getMainCarrier)())._bugtrackNextjsCloudflare = true;
}
/**
* Whether `withBugTrack` of `@bugtrack/nextjs/cloudflare` set up the async context of this Worker, also outside a request.
*/
function isAsyncContextOwnedByNextjsCloudflare() {
	return !!(0, _bugtrack_core.getAsyncContextStrategy)((0, _bugtrack_core.getMainCarrier)())._bugtrackNextjsCloudflare;
}
/**
* Whether `withBugTrack` of `@bugtrack/nextjs/cloudflare` set up the async context of this Worker, or a request of
* `withBugTrack` from `@bugtrack/cloudflare` runs. A client of `init` would then replace its async context strategy while
* a request runs (#24603).
*/
function isAsyncContextOwnedByCloudflare() {
	const strategy = (0, _bugtrack_core.getAsyncContextStrategy)((0, _bugtrack_core.getMainCarrier)());
	const asyncLocalStorage = strategy.getTracingChannelBinding?.()?.asyncLocalStorage;
	return isAsyncContextOwnedByNextjsCloudflare() || !strategy.withActiveSpan && asyncLocalStorage?.getStore() !== void 0 && _bugtrack_core.GLOBAL_OBJ.navigator?.userAgent === "Cloudflare-Workers";
}
/**
* Sets the build release of `withBugTrackConfig` on the current client if it has none, and stores it for the clients
* that `withBugTrack` of `@bugtrack/nextjs/cloudflare` creates later. Only code that Next.js compiles can read it.
*/
function setCloudflareWorkerRelease(release) {
	var _ref;
	(_ref = _bugtrack_core.GLOBAL_OBJ)._bugtrackRelease ?? (_ref._bugtrackRelease = release);
	const options = (0, _bugtrack_core.getClient)()?.getOptions();
	if (options && !options.release) options.release = release;
}
exports.cloudflareWaitUntil = cloudflareWaitUntil;
exports.flushSafelyWithTimeout = flushSafelyWithTimeout;
exports.isAsyncContextOwnedByCloudflare = isAsyncContextOwnedByCloudflare;
exports.isAsyncContextOwnedByNextjsCloudflare = isAsyncContextOwnedByNextjsCloudflare;
exports.isCloudflareWaitUntilAvailable = isCloudflareWaitUntilAvailable;
exports.markAsyncContextOwnedByNextjsCloudflare = markAsyncContextOwnedByNextjsCloudflare;
exports.setCloudflareWorkerRelease = setCloudflareWorkerRelease;
exports.waitUntil = waitUntil;

//# sourceMappingURL=responseEnd.js.map