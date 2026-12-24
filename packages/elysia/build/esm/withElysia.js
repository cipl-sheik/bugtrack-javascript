import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_ROUTE, URL_FULL, URL_PATH } from "@bugtrack/conventions/attributes";
import { HANDLER, HTTP_SERVER, MIDDLEWARE } from "@bugtrack/conventions/op";
import { HTTP_SPAN_NAME_FALLBACK, REQUEST_HANDLER_SPAN_NAME_FALLBACK, captureException, continueTrace, filterCollectedUrl, getActiveSpan, getClient, getIsolationScope, getRootSpan, getTraceData, hasSpanStreamingEnabled, setHttpStatus, startInactiveSpan, startSpanManual, updateSpanName, winterCGRequestToRequestData, withIsolationScope } from "@bugtrack/core";
// src/withElysia.ts
const ELYSIA_ORIGIN = "auto.http.elysia";
/**
* Map Elysia lifecycle phase names to BugTrack span ops.
*/
const ELYSIA_LIFECYCLE_OP_MAP = {
	Request: MIDDLEWARE,
	Parse: MIDDLEWARE,
	Transform: MIDDLEWARE,
	BeforeHandle: MIDDLEWARE,
	Handle: HANDLER,
	AfterHandle: MIDDLEWARE,
	MapResponse: MIDDLEWARE,
	AfterResponse: MIDDLEWARE,
	Error: MIDDLEWARE
};
function isBun() {
	return typeof Bun !== "undefined";
}
/**
* Per-request storage for the root span reference.
* .wrap() captures the root span and .trace() reads it.
* This is necessary because Elysia's .trace() callbacks may run in a different
* async context where getActiveSpan() returns undefined.
*/
const rootSpanForRequest = /* @__PURE__ */ new WeakMap();
const instrumentedApps = /* @__PURE__ */ new WeakSet();
/**
* Updates the root span and isolation scope with the parameterized route name.
*/
function updateRouteTransactionName(request, method, route) {
	const transactionName = `${method} ${route}`;
	function applyRouteToSpan(span) {
		updateSpanName(span, transactionName);
		span.setAttributes({
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
			[HTTP_ROUTE]: route
		});
	}
	const rootSpan = rootSpanForRequest.get(request);
	if (rootSpan) applyRouteToSpan(rootSpan);
	else {
		const activeSpan = getActiveSpan();
		if (activeSpan) applyRouteToSpan(getRootSpan(activeSpan));
	}
	getIsolationScope().setTransactionName(transactionName);
}
function defaultShouldHandleError(context) {
	const status = context.set.status;
	if (status === void 0) return true;
	const statusCode = parseInt(String(status), 10);
	if (Number.isNaN(statusCode)) return true;
	return statusCode >= 500 || statusCode <= 299;
}
/**
* Instruments a single Elysia lifecycle phase by creating a BugTrack span for it,
* and child spans for each individual handler within the phase.
*
* @param rootSpan - The root server span to parent lifecycle spans under.
*   Must be passed explicitly because Elysia's .trace() listener callbacks run
*   in a different async context where getActiveSpan() returns undefined.
* @param context - The request context. Read `route` off it inside the listener:
*   Elysia assigns the route when the request enters the compiled handler, which
*   is after `.trace()` hands out its listeners.
*/
function instrumentLifecyclePhase(phaseName, listener, rootSpan, context) {
	const op = ELYSIA_LIFECYCLE_OP_MAP[phaseName];
	if (!op) return;
	listener((process) => {
		const client = getClient();
		const isRequestHandlerSpan = op === HANDLER;
		const isStreamedRequestHandlerSpan = isRequestHandlerSpan && !!client && hasSpanStreamingEnabled(client);
		const routeAttribute = isRequestHandlerSpan && context.route ? { [HTTP_ROUTE]: context.route } : {};
		const phaseSpan = startInactiveSpan({
			name: isStreamedRequestHandlerSpan ? context.route || REQUEST_HANDLER_SPAN_NAME_FALLBACK : phaseName,
			parentSpan: rootSpan,
			attributes: {
				[BUGTRACK_OP]: op,
				[BUGTRACK_ORIGIN]: ELYSIA_ORIGIN,
				...routeAttribute
			}
		});
		if (process.total > 0) process.onEvent((child) => {
			const handlerName = child.name || "anonymous";
			const childSpan = startInactiveSpan({
				name: isStreamedRequestHandlerSpan ? context.route || REQUEST_HANDLER_SPAN_NAME_FALLBACK : handlerName,
				parentSpan: phaseSpan,
				attributes: {
					[BUGTRACK_OP]: op,
					[BUGTRACK_ORIGIN]: ELYSIA_ORIGIN,
					...routeAttribute,
					...isRequestHandlerSpan && child.name ? { [CODE_FUNCTION_NAME]: child.name } : {}
				}
			});
			child.onStop(() => {
				childSpan.end();
			});
		});
		process.onStop(() => {
			phaseSpan.end();
		});
	});
}
/**
* Integrate BugTrack with an Elysia app for error handling, request context,
* and tracing. Returns the app instance for chaining.
*
* Should be called at the **start** of the chain before defining routes.
*
* @param app The Elysia instance
* @param options Configuration options
* @returns The same Elysia instance for chaining
*
* @example
* ```javascript
* import * as BugTrack from '@bugtrack/elysia';
* import { Elysia } from 'elysia';
*
* BugTrack.withElysia(new Elysia())
*   .get('/', () => 'Hello World')
*   .listen(3000);
* ```
*/
function withElysia(app, options = {}) {
	if (instrumentedApps.has(app)) return app;
	instrumentedApps.add(app);
	app.wrap((fn, request) => {
		if (isBun()) return (...args) => {
			return withIsolationScope(() => {
				return continueTrace({
					bugtrackTrace: request.headers.get("bugtrack-trace") || "",
					baggage: request.headers.get("baggage")
				}, () => {
					const client = getClient();
					return startSpanManual({
						name: client && hasSpanStreamingEnabled(client) ? request.method?.toUpperCase() || HTTP_SPAN_NAME_FALLBACK : `${request.method} ${new URL(request.url).pathname}`,
						attributes: {
							[BUGTRACK_OP]: HTTP_SERVER,
							[BUGTRACK_ORIGIN]: ELYSIA_ORIGIN,
							[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[URL_FULL]: filterCollectedUrl(request.url),
							[URL_PATH]: new URL(request.url).pathname
						}
					}, (rootSpan) => {
						rootSpanForRequest.set(request, rootSpan);
						try {
							const result = fn(...args);
							if (result instanceof Promise) return result.then((res) => {
								rootSpanForRequest.delete(request);
								rootSpan.end();
								return res;
							}, (err) => {
								rootSpanForRequest.delete(request);
								rootSpan.end();
								throw err;
							});
							rootSpanForRequest.delete(request);
							rootSpan.end();
							return result;
						} catch (err) {
							rootSpanForRequest.delete(request);
							rootSpan.end();
							throw err;
						}
					});
				});
			});
		};
		const activeSpan = getActiveSpan();
		if (activeSpan) rootSpanForRequest.set(request, getRootSpan(activeSpan));
		return fn;
	});
	const traceHandler = (lifecycle) => {
		const rootSpan = rootSpanForRequest.get(lifecycle.context.request);
		const phases = [
			["Request", lifecycle.onRequest],
			["Parse", lifecycle.onParse],
			["Transform", lifecycle.onTransform],
			["BeforeHandle", lifecycle.onBeforeHandle],
			["Handle", lifecycle.onHandle],
			["AfterHandle", lifecycle.onAfterHandle],
			["MapResponse", lifecycle.onMapResponse],
			["AfterResponse", lifecycle.onAfterResponse],
			["Error", lifecycle.onError]
		];
		for (const [phaseName, listener] of phases) if (listener) instrumentLifecyclePhase(phaseName, listener, rootSpan, lifecycle.context);
	};
	app.trace({ as: "global" }, traceHandler);
	app.onRequest(function bugtrackOnRequest(context) {
		getIsolationScope().setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(context.request) });
	});
	const elysiaApp = app;
	elysiaApp.onAfterHandle({ as: "global" }, function bugtrackOnAfterHandle(context) {
		if (context.route) updateRouteTransactionName(context.request, context.request.method, context.route);
		const traceData = getTraceData();
		if (traceData["bugtrack-trace"]) context.set.headers["bugtrack-trace"] = traceData["bugtrack-trace"];
		if (traceData.baggage) context.set.headers["baggage"] = traceData.baggage;
	});
	elysiaApp.onError({ as: "global" }, function bugtrackOnError(context) {
		if (context.route) updateRouteTransactionName(context.request, context.request.method, context.route);
		const rootSpan = rootSpanForRequest.get(context.request);
		if (rootSpan) {
			const statusCode = parseInt(String(context.set.status), 10);
			setHttpStatus(rootSpan, Number.isNaN(statusCode) ? 500 : statusCode);
		}
		if ((options?.shouldHandleError || defaultShouldHandleError)(context)) captureException(context.error, { mechanism: {
			type: "auto.http.elysia.on_error",
			handled: false
		} });
	});
	return app;
}
export { withElysia };

//# sourceMappingURL=withElysia.js.map