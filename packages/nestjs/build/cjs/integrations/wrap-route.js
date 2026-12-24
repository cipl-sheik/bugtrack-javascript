let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_helpers = require("./helpers.js");
require("./enums.js");
// src/integrations/wrap-route.ts
/**
* Shared span-emitting logic for the NestJS route/controller spans
* (app-creation / request-context / request-handler). Used by the orchestrion
* channel subscriber.
*/
const NESTJS_COMPONENT = "@nestjs/core";
/** Span options for the `Create Nest App` (app_creation, `function` op) span. */
function getAppCreationSpanOptions(moduleVersion, moduleName) {
	return {
		name: "Create Nest App",
		attributes: {
			component: NESTJS_COMPONENT,
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: require_helpers.HTTP_ORIGIN,
			["nestjs.type"]: "app_creation",
			["nestjs.version"]: moduleVersion || void 0,
			["nestjs.module"]: moduleName || void 0
		}
	};
}
/**
* Wrap the route-handler callback so each invocation opens the request-handler
* (`handler` op) span. Preserve the original `.name`, reflect-metadata, and own
* properties so NestJS reflection and other decorators are unaffected.
*/
function wrapRouteHandler(callback, moduleVersion) {
	if (require_helpers.isWrapped(callback)) return callback;
	const spanName = callback.name || "anonymous nest handler";
	const attributes = {
		component: NESTJS_COMPONENT,
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HANDLER,
		[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: require_helpers.HTTP_ORIGIN,
		["nestjs.type"]: "handler",
		["nestjs.callback"]: callback.name,
		["nestjs.version"]: moduleVersion || void 0
	};
	const wrapped = function(...args) {
		const client = (0, _bugtrack_core.getClient)();
		const isStreamedSpan = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		return (0, _bugtrack_core.startSpan)({
			name: isStreamedSpan ? _bugtrack_core.REQUEST_HANDLER_SPAN_NAME_FALLBACK : spanName,
			attributes
		}, () => callback.apply(this, args));
	};
	if (callback.name) Object.defineProperty(wrapped, "name", { value: callback.name });
	require_helpers.copyDecoratorState(callback, wrapped);
	require_helpers.markWrapped(wrapped);
	return wrapped;
}
/** `http.server` spans whose route comes from Nest and not from a framework integration. */
const spansWithNestRoute = /* @__PURE__ */ new WeakSet();
/**
* `@nestjs/platform-node` has no framework integration that puts the route on the `http.server` span.
*
* Keep a route that a framework integration set, because it can differ from the one of Nest, e.g. for
* catch-all routes. A route that Nest set is replaced, because a handler can pass the request on to the
* next matching route with `next()`.
*/
function setRouteOnHttpServerSpan(route) {
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	const rootSpan = activeSpan && (0, _bugtrack_core.getRootSpan)(activeSpan);
	if (rootSpan && (spansWithNestRoute.has(rootSpan) || !(0, _bugtrack_core.spanToJSON)(rootSpan).attributes[_bugtrack_conventions_attributes.HTTP_ROUTE])) {
		spansWithNestRoute.add(rootSpan);
		(0, _bugtrack_server_utils.setHttpServerSpanRouteAttribute)(route);
	}
}
/**
* `BugTrackTracingInterceptor` sets the same name, but it runs after the guards, so errors thrown in a
* guard would keep the raw URL.
*/
function setTransactionNameOnIsolationScope(method, route) {
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	if (isolationScope !== (0, _bugtrack_core.getDefaultIsolationScope)()) isolationScope.setTransactionName(`${(method || "GET").toUpperCase()} ${route}`);
}
/**
* Wrap the per-request handler that `RouterExecutionContext.create` returns so
* each request opens the request-context (`function` op) span (REQUEST_CONTEXT),
* carrying controller/callback names plus the per-request http.* attributes.
*/
function wrapRequestContextHandler(handler, instanceName, callbackName, moduleVersion) {
	const spanName = callbackName ? `${instanceName}.${callbackName}` : instanceName;
	const wrapped = function(...handlerArgs) {
		const req = handlerArgs[0] || {};
		const httpRoute = req.route?.path || req.routeOptions?.url || req.routerPath;
		if (httpRoute && !req.baseUrl) {
			setRouteOnHttpServerSpan(httpRoute);
			if (req.route) setTransactionNameOnIsolationScope(req.method, httpRoute);
		}
		const attributes = {
			component: NESTJS_COMPONENT,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: require_helpers.HTTP_ORIGIN,
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: spanName,
			["nestjs.type"]: "request_context",
			["nestjs.controller"]: instanceName,
			["nestjs.callback"]: callbackName,
			["nestjs.version"]: moduleVersion || void 0,
			[_bugtrack_conventions_attributes.HTTP_ROUTE]: httpRoute || void 0,
			[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: req.method || void 0,
			[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(req.originalUrl || req.url || void 0)
		};
		return (0, _bugtrack_core.startSpan)({
			name: spanName,
			attributes
		}, () => handler.apply(this, handlerArgs));
	};
	require_helpers.markWrapped(wrapped);
	return wrapped;
}
exports.getAppCreationSpanOptions = getAppCreationSpanOptions;
exports.wrapRequestContextHandler = wrapRequestContextHandler;
exports.wrapRouteHandler = wrapRouteHandler;

//# sourceMappingURL=wrap-route.js.map