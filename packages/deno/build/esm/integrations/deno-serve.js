import { debug, defineIntegration } from "@bugtrack/core";
import { DEFAULT_IGNORE_STATUS_CODES, processHttpServerTransactionEvent } from "@bugtrack/core/server";
import { wrapDenoRequestHandler } from "../wrap-deno-request-handler.js";
// src/integrations/deno-serve.ts
const INTEGRATION_NAME = "DenoServe";
const isSimpleHandler = (p) => typeof p[0] === "function";
const isServeOptWithFunction = (p) => p.length >= 2 && typeof p[1] === "function" && !!p[0] && typeof p[0] === "object";
const isServeInitOptions = (p) => typeof p[0] === "object" && !!p[0] && !isServeOptWithFunction(p) && "handler" in p[0] && typeof p[0].handler === "function";
const applyHandlerWrap = (handler, serveOptions) => (request, info) => wrapDenoRequestHandler({
	request,
	info,
	serveOptions,
	getRequestOptions: getDenoServeRequestOptions
}, () => handler(request, info));
const instrumentedDenoServe = (serve) => new Proxy(serve, { apply(target, thisArg, args) {
	if (isSimpleHandler(args)) args[0] = applyHandlerWrap(args[0]);
	else if (isServeOptWithFunction(args)) args[1] = applyHandlerWrap(args[1], args[0]);
	else if (isServeInitOptions(args)) args[0].handler = applyHandlerWrap(args[0].handler, args[0]);
	return target.apply(thisArg, args);
} });
/** The incoming request options of the client's `denoServeIntegration`, if it has one. */
function getDenoServeRequestOptions(client) {
	return client.getIntegrationByName(INTEGRATION_NAME)?.requestOptions;
}
const _denoServeIntegration = ((options = {}) => {
	const ignoreStatusCodes = options.ignoreStatusCodes ?? DEFAULT_IGNORE_STATUS_CODES;
	return {
		name: INTEGRATION_NAME,
		requestOptions: {
			maxRequestBodySize: options.maxRequestBodySize,
			ignoreRequestBody: options.ignoreRequestBody,
			ignoreIncomingRequests: options.ignoreIncomingRequests,
			ignoreStaticAssets: options.ignoreStaticAssets ?? true,
			spans: options.spans,
			onSpanCreated: options.onSpanCreated,
			onSpanEnd: options.onSpanEnd,
			sessions: options.sessions ?? true,
			sessionFlushingDelayMS: options.sessionFlushingDelayMS
		},
		processEvent(event) {
			return processHttpServerTransactionEvent(event, ignoreStatusCodes, "auto.http.deno");
		},
		setupOnce() {
			const originalServe = Deno.serve;
			const wrappedServe = instrumentedDenoServe(originalServe);
			try {
				const descriptor = Object.getOwnPropertyDescriptor(Deno, "serve");
				Object.defineProperty(Deno, "serve", {
					configurable: descriptor?.configurable ?? true,
					enumerable: descriptor?.enumerable ?? true,
					writable: true,
					value: wrappedServe
				});
			} catch (error) {
				debug.warn("Could not instrument Deno.serve.", error);
			}
		}
	};
});
/**
* Traces incoming requests handled by `Deno.serve` and captures errors thrown in the handler.
*/
const denoServeIntegration = defineIntegration(_denoServeIntegration);
export { denoServeIntegration };

//# sourceMappingURL=deno-serve.js.map