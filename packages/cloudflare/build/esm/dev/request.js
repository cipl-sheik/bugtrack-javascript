import { initBaseSdk } from "./baseSdk.js";
import { wrapRequestHandlerWithInit } from "./wrapRequestHandlerWithInit.js";
import { httpServerIntegration } from "./integrations/httpServer.js";
// src/request.ts
/**
* Wraps a cloudflare request handler in BugTrack instrumentation.
*
* The client uses the same default integrations as `init`, without setting up an OpenTelemetry
* tracer provider. This entry point also works on runtimes that cannot enable the `nodejs_compat`
* compatibility flag, such as Shopify Oxygen.
*/
function wrapRequestHandler(wrapperOptions, handler) {
	return wrapRequestHandlerWithInit(wrapperOptions, handler, initBaseSdk);
}
export { httpServerIntegration, wrapRequestHandler };

//# sourceMappingURL=request.js.map