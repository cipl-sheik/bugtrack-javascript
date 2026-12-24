Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_baseSdk = require("./baseSdk.js");
const require_wrapRequestHandlerWithInit = require("./wrapRequestHandlerWithInit.js");
const require_httpServer = require("./integrations/httpServer.js");
// src/request.ts
/**
* Wraps a cloudflare request handler in BugTrack instrumentation.
*
* The client uses the same default integrations as `init`, without setting up an OpenTelemetry
* tracer provider. This entry point also works on runtimes that cannot enable the `nodejs_compat`
* compatibility flag, such as Shopify Oxygen.
*/
function wrapRequestHandler(wrapperOptions, handler) {
	return require_wrapRequestHandlerWithInit.wrapRequestHandlerWithInit(wrapperOptions, handler, require_baseSdk.initBaseSdk);
}
exports.httpServerIntegration = require_httpServer.httpServerIntegration;
exports.wrapRequestHandler = wrapRequestHandler;

//# sourceMappingURL=request.js.map