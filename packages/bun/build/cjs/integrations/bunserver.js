let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_server_utils_request_handler = require("@bugtrack/server-utils/request-handler");
// src/integrations/bunserver.ts
const INTEGRATION_NAME = "BunServer";
/** The incoming request options of the client's `bunServerIntegration`, if it has one. */
function getBunServerRequestOptions(client) {
	return client.getIntegrationByName(INTEGRATION_NAME)?.requestOptions;
}
const _bunServerIntegration = ((options = {}) => {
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
		setupOnce() {
			instrumentBunServe();
		}
	};
});
/**
* Instruments `Bun.serve` to automatically create transactions and capture errors.
*
* Does not support instrumenting static routes.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.bunServerIntegration(),
*   ],
* })
* ```
*/
const bunServerIntegration = (0, _bugtrack_core.defineIntegration)(_bunServerIntegration);
let hasPatchedBunServe = false;
/**
* Instruments Bun.serve by patching it's options.
*
* Only exported for tests.
*/
function instrumentBunServe() {
	if (hasPatchedBunServe) return;
	Bun.serve = new Proxy(Bun.serve, { apply(serveTarget, serveThisArg, serveArgs) {
		instrumentBunServeOptions(serveArgs[0]);
		const server = serveTarget.apply(serveThisArg, serveArgs);
		const originalReload = server.reload.bind(server);
		server.reload = (serveOptions) => {
			instrumentBunServeOptions(serveOptions);
			return originalReload(serveOptions);
		};
		return server;
	} });
	hasPatchedBunServe = true;
}
/**
* Instruments Bun.serve options.
*
* @param serveOptions - The options for the Bun.serve function.
*/
function instrumentBunServeOptions(serveOptions) {
	instrumentBunServeOptionFetch(serveOptions);
	instrumentBunServeOptionRoutes(serveOptions);
}
/**
* Instruments the `fetch` option of Bun.serve.
*
* @param serveOptions - The options for the Bun.serve function.
*/
function instrumentBunServeOptionFetch(serveOptions) {
	if (typeof serveOptions.fetch !== "function") return;
	serveOptions.fetch = new Proxy(serveOptions.fetch, { apply(fetchTarget, fetchThisArg, fetchArgs) {
		return wrapRequestHandler(fetchTarget, fetchThisArg, fetchArgs);
	} });
}
/**
* Instruments the `routes` option of Bun.serve.
*
* @param serveOptions - The options for the Bun.serve function.
*/
function instrumentBunServeOptionRoutes(serveOptions) {
	if (!serveOptions.routes) return;
	if (typeof serveOptions.routes !== "object") return;
	Object.keys(serveOptions.routes).forEach((route) => {
		const routeHandler = serveOptions.routes[route];
		if (typeof routeHandler === "function") serveOptions.routes[route] = new Proxy(routeHandler, { apply: (routeHandlerTarget, routeHandlerThisArg, routeHandlerArgs) => {
			return wrapRequestHandler(routeHandlerTarget, routeHandlerThisArg, routeHandlerArgs, route);
		} });
		if (routeHandler instanceof Response) return;
		if (typeof routeHandler === "object") Object.entries(routeHandler).forEach(([routeHandlerObjectHandlerKey, routeHandlerObjectHandler]) => {
			if (typeof routeHandlerObjectHandler === "function") serveOptions.routes[route][routeHandlerObjectHandlerKey] = new Proxy(routeHandlerObjectHandler, { apply: (routeHandlerObjectHandlerTarget, routeHandlerObjectHandlerThisArg, routeHandlerObjectHandlerArgs) => {
				return wrapRequestHandler(routeHandlerObjectHandlerTarget, routeHandlerObjectHandlerThisArg, routeHandlerObjectHandlerArgs, route);
			} });
		});
	});
}
function wrapRequestHandler(target, thisArg, args, route) {
	return (0, _bugtrack_core.withIsolationScope)(async (isolationScope) => {
		const request = args[0];
		const runHandler = () => Promise.resolve(target.apply(thisArg, args));
		const client = (0, _bugtrack_core.getClient)();
		if (!client) {
			_bugtrack_core.debug.warn("Cannot instrument Bun.serve request. No client defined.");
			return runHandler();
		}
		const attributes = {};
		for (const [key, value] of Object.entries(request.params ?? {})) attributes[`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`] = String(value);
		return (0, _bugtrack_server_utils_request_handler.wrapServerRequestHandler)({
			request,
			client,
			isolationScope,
			options: getBunServerRequestOptions(client),
			origin: "auto.http.bun.serve",
			mechanism: {
				type: "auto.http.bun.serve",
				handled: false
			},
			getSocketAddress: () => getRequestIP(args[1], request),
			routeName: route,
			attributes
		}, runHandler);
	});
}
function getRequestIP(server, request) {
	if (typeof server?.requestIP !== "function") return;
	try {
		return server.requestIP(request) ?? void 0;
	} catch {
		return;
	}
}
exports.bunServerIntegration = bunServerIntegration;
exports.instrumentBunServe = instrumentBunServe;

//# sourceMappingURL=bunserver.js.map