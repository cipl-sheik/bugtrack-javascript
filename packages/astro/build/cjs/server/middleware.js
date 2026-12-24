let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
// src/server/middleware.ts
function sendErrorToBugTrack(e) {
	const objectifiedErr = (0, _bugtrack_core.objectify)(e);
	(0, _bugtrack_core.captureException)(objectifiedErr, { mechanism: {
		type: "auto.middleware.astro",
		handled: false
	} });
	return objectifiedErr;
}
const SDK_NAME = "bugtrack.javascript.astro";
const handleRequest = (options) => {
	const handlerOptions = { ...options };
	return async (ctx, next) => {
		const client = (0, _bugtrack_core.getClient)();
		if (!client) return next();
		const tunnelResponse = (0, _bugtrack_core_server.handleServedTunnelRequest)(ctx.request);
		if (tunnelResponse) return tunnelResponse;
		const sdk = client.getOptions()._metadata?.sdk;
		if (sdk && sdk.name !== SDK_NAME) {
			sdk.name = SDK_NAME;
			sdk.packages = [{
				name: "npm:@bugtrack/astro",
				version: _bugtrack_core.SDK_VERSION
			}, ...sdk.packages || []];
		}
		if (isPrerenderedRequest(ctx)) return handleStaticRoute(ctx, next);
		const activeSpan = (0, _bugtrack_core.getActiveSpan)();
		const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
		if (rootSpan && (0, _bugtrack_core.spanToJSON)(rootSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "http.server") return enhanceHttpServerSpan(ctx, next, rootSpan);
		return instrumentRequestStartHttpServerSpan(ctx, next, handlerOptions);
	};
};
async function handleStaticRoute(ctx, next) {
	const parametrizedRoute = getParametrizedRoute(ctx);
	const requestStart = (0, _bugtrack_core.timestampInSeconds)();
	try {
		return injectMetaTagsInResponse(await next(), getMetaTagsStr({
			prerenderStart: requestStart,
			parametrizedRoute
		}));
	} catch (e) {
		sendErrorToBugTrack(e);
		throw e;
	}
}
async function enhanceHttpServerSpan(ctx, next, rootSpan) {
	const locals = ctx.locals;
	if (locals?.__bugtrack_wrapped__) return next();
	if (locals) (0, _bugtrack_core.addNonEnumerableProperty)(locals, "__bugtrack_wrapped__", true);
	const request = ctx.request;
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	const method = request.method;
	try {
		const parametrizedRoute = getParametrizedRoute(ctx);
		rootSpan.setAttributes({
			method,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.astro"
		});
		if (parametrizedRoute) {
			(0, _bugtrack_server_utils.setHttpServerSpanRouteAttribute)(parametrizedRoute);
			isolationScope.setTransactionName(`${method} ${parametrizedRoute}`);
		}
		try {
			return injectMetaTagsInResponse(await next(), getMetaTagsStr({ parametrizedRoute }));
		} catch (e) {
			sendErrorToBugTrack(e);
			throw e;
		}
	} finally {
		await (0, _bugtrack_core_server.flushIfServerless)();
	}
}
async function instrumentRequestStartHttpServerSpan(ctx, next, options) {
	const locals = ctx.locals;
	if (locals?.__bugtrack_wrapped__) return next();
	if (locals) (0, _bugtrack_core.addNonEnumerableProperty)(locals, "__bugtrack_wrapped__", true);
	const request = ctx.request;
	const client = (0, _bugtrack_core.getClient)();
	if (!client) return next();
	const { method, headers } = request;
	return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
		return (0, _bugtrack_core.continueTrace)({
			bugtrackTrace: headers?.get("bugtrack-trace") || void 0,
			baggage: headers?.get("baggage")
		}, async () => {
			(0, _bugtrack_core.getCurrentScope)().setSDKProcessingMetadata({ normalizedRequest: (0, _bugtrack_core.winterCGRequestToRequestData)(request) });
			if (options.trackClientIp ?? client.getDataCollectionOptions().userInfo) isolationScope.setUser({ ip_address: getClientAddress(ctx) });
			try {
				const parametrizedRoute = getParametrizedRoute(ctx);
				const source = parametrizedRoute ? "route" : "url";
				const attributes = {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.astro",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: source,
					[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: method,
					method,
					[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(ctx.url.href),
					[_bugtrack_conventions_attributes.URL_PATH]: ctx.url.pathname,
					...(0, _bugtrack_core.httpHeadersToSpanAttributes)((0, _bugtrack_core.winterCGHeadersToDict)(request.headers), client.getDataCollectionOptions())
				};
				if (parametrizedRoute) attributes[_bugtrack_conventions_attributes.HTTP_ROUTE] = parametrizedRoute;
				attributes[_bugtrack_conventions_attributes.URL_QUERY] = (0, _bugtrack_core.filterCollectedUrlQuery)((0, _bugtrack_core.getUrlQuery)(ctx.url.search));
				attributes[_bugtrack_conventions_attributes.URL_FRAGMENT] = (0, _bugtrack_core.filterCollectedUrlFragment)((0, _bugtrack_core.getUrlFragment)(ctx.url.hash));
				const transactionName = `${method} ${parametrizedRoute || ctx.url.pathname}`;
				isolationScope.setTransactionName(transactionName);
				const name = parametrizedRoute || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? transactionName : method?.toUpperCase() || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK;
				return await (0, _bugtrack_core.startSpan)({
					attributes,
					name
				}, async (span) => {
					try {
						const originalResponse = await next();
						if (originalResponse.status) (0, _bugtrack_core.setHttpStatus)(span, originalResponse.status);
						return injectMetaTagsInResponse(originalResponse, getMetaTagsStr({ parametrizedRoute }));
					} catch (e) {
						sendErrorToBugTrack(e);
						throw e;
					}
				});
			} finally {
				await (0, _bugtrack_core_server.flushIfServerless)();
			}
		});
	});
}
/**
* This function optimistically assumes that the HTML coming in chunks will not be split
* within the <head> tag. If this still happens, we simply won't replace anything.
*/
function addMetaTagToHead(htmlChunk, metaTagsStr) {
	if (typeof htmlChunk !== "string" || !metaTagsStr) return htmlChunk;
	let replaced = false;
	return htmlChunk.replace(/"[^"]*"|'[^']*'|(<head>)/g, (match, headTag) => {
		if (headTag && !replaced) {
			replaced = true;
			return `<head>${metaTagsStr}`;
		}
		return match;
	});
}
/**
* `prerenderStart` is set for a prerendered page, in seconds. Every visitor gets the same prerendered HTML, so it
* must not carry the trace of the render. The empty `bugtrack-cache-origin` tag marks the pageload as static without a
* link, because the build sends no spans.
*/
function getMetaTagsStr({ prerenderStart, parametrizedRoute }) {
	const parts = [prerenderStart === void 0 ? (0, _bugtrack_core.getTraceMetaTags)() : (0, _bugtrack_core_server._INTERNAL_getCacheOriginMetaTags)(void 0, prerenderStart)];
	if (parametrizedRoute) parts.push(`<meta name="bugtrack-route-name" content="${encodeURIComponent(parametrizedRoute)}"/>`);
	return parts.join("\n");
}
/**
* Interpolates the route from the URL and the passed params.
* Best we can do to get a route name instead of a raw URL.
*
* exported for testing
*
* @param rawUrlPathname - The raw URL pathname, e.g. '/users/123/details'
* @param params - The params object, e.g. `{ userId: '123' }`
*
* @returns The interpolated route, e.g. '/users/[userId]/details'
*/
function interpolateRouteFromUrlAndParams(rawUrlPathname, params) {
	const decodedUrlPathname = tryDecodeUrl(rawUrlPathname);
	if (!decodedUrlPathname) return;
	const valuesToMultiSegmentParams = {};
	const valuesToParams = {};
	Object.entries(params).forEach(([key, value]) => {
		if (!value) return;
		if (value.includes("/")) {
			valuesToMultiSegmentParams[value] = key;
			return;
		}
		valuesToParams[value] = key;
	});
	function replaceWithParamName(segment) {
		const param = valuesToParams[segment];
		if (param) return `[${param}]`;
		return segment;
	}
	return Object.keys(valuesToMultiSegmentParams).reduce((acc, key) => {
		return acc.replace(key, `[${valuesToMultiSegmentParams[key]}]`);
	}, decodedUrlPathname).split("/").map((segment) => {
		if (!segment) return "";
		if (valuesToParams[segment]) return replaceWithParamName(segment);
		const segmentParts = segment.split("-");
		if (segmentParts.length > 1) return segmentParts.map((part) => replaceWithParamName(part)).join("-");
		return segment;
	}).join("/").replace(/^(.+?)\/$/, "$1");
}
function tryDecodeUrl(url) {
	try {
		return decodeURI(url);
	} catch {
		return;
	}
}
/**
* Astro 5+ sets `isPrerendered`. Older versions only tell a prerendered page by `clientAddress`, which throws
* there. That check also matches on-demand pages on adapters without a client address, so it is the fallback.
*/
function isPrerenderedRequest(context) {
	if (typeof context.isPrerendered === "boolean") return context.isPrerendered;
	return getClientAddress(context) == null;
}
function getClientAddress(context) {
	try {
		return context.clientAddress;
	} catch {
		return;
	}
}
/**
* Join Astro route segments into a case-sensitive single path string.
*
* Astro v5 and v6 lowercase the parametrized route. Joining segments manually
* is recommended to get the correct casing of the routes.
* Recommendation in comment: https://github.com/withastro/astro/issues/13885#issuecomment-2934203029
* Function Reference: https://github.com/joanrieu/astro-typed-links/blob/b3dc12c6fe8d672a2bc2ae2ccc57c8071bbd09fa/package/src/integration.ts#L16
*/
function joinRouteSegments(segments) {
	return `/${segments.map((segment) => segment.map((routePart) => routePart.dynamic ? `[${routePart.content}]` : routePart.content).join("")).join("/")}`;
}
function getParametrizedRoute(ctx) {
	try {
		const rawRoutePattern = ctx.routePattern;
		const matchedRouteSegmentsFromManifest = (ctx?.[Symbol.for("context.routes")]?.manifest?.routes ?? ctx?.[Symbol.for("astro.pipeline")]?.manifest?.routes)?.find((route) => route?.routeData?.route === rawRoutePattern)?.routeData?.segments;
		return matchedRouteSegmentsFromManifest && joinRouteSegments(matchedRouteSegmentsFromManifest) || rawRoutePattern || interpolateRouteFromUrlAndParams(ctx.url.pathname, ctx.params);
	} catch {
		return;
	}
}
function injectMetaTagsInResponse(originalResponse, metaTagsStr) {
	try {
		if (!originalResponse.headers.get("content-type")?.startsWith("text/html")) return originalResponse;
		const originalBody = originalResponse.body;
		if (!originalBody) return originalResponse;
		const decoder = new TextDecoder();
		const newResponseStream = new ReadableStream({ start: async (controller) => {
			const body = originalBody;
			async function* bodyReporter() {
				try {
					for await (const chunk of body) yield chunk;
				} catch (e) {
					sendErrorToBugTrack(e);
					throw e;
				}
			}
			try {
				for await (const chunk of bodyReporter()) {
					const modifiedHtml = addMetaTagToHead(typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true }), metaTagsStr);
					controller.enqueue(new TextEncoder().encode(modifiedHtml));
				}
			} catch (e) {
				controller.error(e);
			} finally {
				controller.close();
			}
		} });
		return new Response(newResponseStream, {
			status: originalResponse.status,
			statusText: originalResponse.statusText,
			headers: new Headers(originalResponse.headers)
		});
	} catch (e) {
		sendErrorToBugTrack(e);
		throw e;
	}
}
exports.handleRequest = handleRequest;
exports.interpolateRouteFromUrlAndParams = interpolateRouteFromUrlAndParams;

//# sourceMappingURL=middleware.js.map