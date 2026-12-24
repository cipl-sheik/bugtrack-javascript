let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_svelte = require("@bugtrack/svelte");
const require_tunnel = require("../common/tunnel.js");
const require_browserTracingIntegration = require("./browserTracingIntegration.js");
// src/client/sdk.ts
/**
* Initialize the client side of the BugTrack SvelteKit SDK.
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "sveltekit", ["sveltekit", "svelte"]);
	require_tunnel.applyTunnelBasePath(opts);
	const actualFetch = switchToFetchProxy();
	const client = (0, _bugtrack_svelte.init)(opts);
	if (actualFetch) restoreFetch(actualFetch);
	return client;
}
function getDefaultIntegrations(options) {
	if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) return [...(0, _bugtrack_svelte.getDefaultIntegrations)(options), require_browserTracingIntegration.browserTracingIntegration()];
	return (0, _bugtrack_svelte.getDefaultIntegrations)(options);
}
/**
* During server-side page load, we injected a <script> that wraps `window.fetch` so that
* before a `fetch` call is forwarded to the original `window.fetch`, a function we control
* is also invoked. This function is put onto the global object (`window._bugtrackFetchProxy`)
* so that we can access it here.
*
* In this function we briefly set our fetch proxy as `window.fetch` so that the SDK can
* instrument it.
*
* After initializing the SDK, `restoreFetch` must be called to put back whatever was on `window.fetch` before.
*
* @see ../server/handle.ts (https://github.com/bugtrack/bugtrack-javascript/blob/8d92180c900c2ac98fd127d53703a415c1f191dd/packages/sveltekit/src/server/handle.ts#L60-L81)
*
* @returns the function that was previously on `window.fetch`.
*/
function switchToFetchProxy() {
	const globalWithBugTrackFetchProxy = _bugtrack_svelte.WINDOW;
	const actualFetch = globalWithBugTrackFetchProxy.fetch;
	if (globalWithBugTrackFetchProxy._bugtrackFetchProxy && actualFetch) {
		globalWithBugTrackFetchProxy.fetch = globalWithBugTrackFetchProxy._bugtrackFetchProxy;
		return actualFetch;
	}
}
/**
* Restores the function @param actualFetch to `window.fetch`
* and puts our fetch proxy back onto `window._bugtrackFetchProxy`.
*/
function restoreFetch(actualFetch) {
	const globalWithBugTrackFetchProxy = _bugtrack_svelte.WINDOW;
	globalWithBugTrackFetchProxy._bugtrackFetchProxy = globalWithBugTrackFetchProxy.fetch;
	globalWithBugTrackFetchProxy.fetch = actualFetch;
}
exports.init = init;

//# sourceMappingURL=sdk.js.map