let _bugtrack_core = require("@bugtrack/core");
const require_baseSdk = require("./baseSdk.js");
const require_tracer = require("./opentelemetry/tracer.js");
const require_wrapRequestHandlerWithInit = require("./wrapRequestHandlerWithInit.js");
require("./clientCache.js");
// src/sdk.ts
/**
* Initializes the cloudflare SDK.
*/
function init(userOptions) {
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	options.enableOpenTelemetrySetup ?? (options.enableOpenTelemetrySetup = false);
	if (options.enableOpenTelemetrySetup) require_tracer.setupOpenTelemetryTracer();
	return require_baseSdk.initBaseSdk(options);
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
	return require_wrapRequestHandlerWithInit.wrapRequestHandlerWithInit(wrapperOptions, handler, init);
}
exports._INTERNAL_wrapRequestHandler = _INTERNAL_wrapRequestHandler;
exports.getDefaultIntegrations = require_baseSdk.getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map