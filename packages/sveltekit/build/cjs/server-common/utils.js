let _bugtrack_core = require("@bugtrack/core");
const require_utils = require("../common/utils.js");
// src/server-common/utils.ts
let fallbackExecutionContextProvider;
/**
* Registers where to get the execution context from when `platform` doesn't carry one.
*
* Since `8.0.0-next.7`, `@sveltejs/adapter-cloudflare` no longer passes a `platform` object to
* SvelteKit at all; `waitUntil` is imported from `cloudflare:workers` instead. That module only
* resolves under the `workerd` export condition, so the entry point for that condition registers it
* here instead of the shared worker code importing it directly.
*
* @see https://github.com/sveltejs/kit/pull/16754
*/
function setCloudflareExecutionContextFallback(provider) {
	fallbackExecutionContextProvider = provider;
}
/**
* Reads the Cloudflare execution context off a SvelteKit `platform` object, falling back to the
* provider registered via `setCloudflareExecutionContextFallback`.
*
* The property name differs by adapter version:
* - `@sveltejs/adapter-cloudflare` <= 7 exposes it as `platform.context`
* - `@sveltejs/adapter-cloudflare` 8 renamed it to `platform.ctx`, and later prereleases dropped
*   `platform` altogether (see the fallback)
*
* We read all of them so that request isolation and `waitUntil`-based flushing keep working across
* the adapter versions our peer range allows. Every access fails silently when the shape changes,
* so dropping any of them costs us events without surfacing an error.
*
* @see https://github.com/sveltejs/kit/pull/16668
*/
function getCloudflareExecutionContext(platform) {
	const { ctx, context } = platform ?? {};
	return ctx ?? context ?? fallbackExecutionContextProvider?.();
}
/**
* Takes a request event and extracts traceparent and DSC data
* from the `bugtrack-trace` and `baggage` DSC headers.
*
* Sets propagation context as a side effect.
*/
function getTracePropagationData(event) {
	return {
		bugtrackTrace: event.request.headers.get("bugtrack-trace") || "",
		baggage: event.request.headers.get("baggage")
	};
}
/**
* Extracts a server-side sveltekit error, filters a couple of known errors we don't want to capture
* and captures the error via `captureException`.
*
* @param e error
*
* @returns an objectified version of @param e
*/
function sendErrorToBugTrack(e, handlerFn) {
	const objectifiedErr = (0, _bugtrack_core.objectify)(e);
	if (require_utils.isRedirect(objectifiedErr) || require_utils.isHttpError(objectifiedErr) && objectifiedErr.status < 500 && objectifiedErr.status >= 400) return objectifiedErr;
	(0, _bugtrack_core.captureException)(objectifiedErr, { mechanism: {
		type: `auto.function.sveltekit.${handlerFn}`,
		handled: false
	} });
	return objectifiedErr;
}
exports.getCloudflareExecutionContext = getCloudflareExecutionContext;
exports.getTracePropagationData = getTracePropagationData;
exports.sendErrorToBugTrack = sendErrorToBugTrack;
exports.setCloudflareExecutionContextFallback = setCloudflareExecutionContextFallback;

//# sourceMappingURL=utils.js.map