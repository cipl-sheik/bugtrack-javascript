import { _INTERNAL_captureOptionsSetByUser } from "@bugtrack/core";
import { getDefaultIntegrations, initBaseSdk } from "./baseSdk.js";
import { setupOpenTelemetryTracer } from "./opentelemetry/tracer.js";
import { wrapRequestHandlerWithInit } from "./wrapRequestHandlerWithInit.js";
import "./clientCache.js";
// src/sdk.ts
/**
* Initializes the cloudflare SDK.
*/
function init(userOptions) {
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	options.enableOpenTelemetrySetup ?? (options.enableOpenTelemetrySetup = false);
	if (options.enableOpenTelemetrySetup) setupOpenTelemetryTracer();
	return initBaseSdk(options);
}
/**
* `wrapRequestHandler` backed by `init`, so the request honors `enableOpenTelemetrySetup`. The
* `@bugtrack/cloudflare/request` variant deliberately skips it to stay usable without `nodejs_compat`.
*
* For framework SDKs building on the main entry point, e.g. SvelteKit, whose OpenTelemetry spans
* need the tracer provider.
*
* @internal
*/
function _INTERNAL_wrapRequestHandler(wrapperOptions, handler) {
	return wrapRequestHandlerWithInit(wrapperOptions, handler, init);
}
export { _INTERNAL_wrapRequestHandler, getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map