import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_FRAGMENT, URL_FULL, URL_PATH, URL_QUERY } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { HTTP_SPAN_NAME_FALLBACK, SDK_VERSION, addNonEnumerableProperty, captureException, continueTrace, filterCollectedUrl, filterCollectedUrlFragment, filterCollectedUrlQuery, getActiveSpan, getClient, getCurrentScope, getIsolationScope, getRootSpan, getTraceMetaTags, getUrlFragment, getUrlQuery, hasSpanStreamingEnabled, httpHeadersToSpanAttributes, objectify, setHttpStatus, spanToJSON, startSpan, timestampInSeconds, winterCGHeadersToDict, winterCGRequestToRequestData, withIsolationScope } from "@bugtrack/core";
import { _INTERNAL_getCacheOriginMetaTags, flushIfServerless, handleServedTunnelRequest } from "@bugtrack/core/server";
import { setHttpServerSpanRouteAttribute } from "@bugtrack/server-utils";
// src/server/middleware.ts
function sendErrorToBugTrack(e) {
	const objectifiedErr = objectify(e);
	captureException(objectifiedErr, { mechanism: {
		type: "auto.middleware.astro",
		handled: false
	} });
	return objectifiedErr;
}
const SDK_NAME = "bugtrack.javascript.astro";
const handleRequest = (options) => {
	const handlerOptions = { ...options };
	return async (ctx, next) => {
		const client = getClient();
		if (!client) return next();
		const tunnelResponse = handleServedTunnelRequest(ctx.request);
		if (tunnelResponse) return tunnelResponse;
		const sdk = client.getOptions()._metadata?.sdk;
		if (sdk && sdk.name !== SDK_NAME) {
			sdk.name = SDK_NAME;
			sdk.packages = [{
				name: "npm:@bugtrack/astro",
				version: SDK_VERSION
			}, ...sdk.packages || []];
		}
		if (isPrerenderedRequest(ctx)) return handleStaticRoute(ctx, next);
		const activeSpan = getActiveSpan();
		const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
		if (rootSpan && spanToJSON(rootSpan).attributes[BUGTRACK_OP] === "http.server") return enhanceHttpServerSpan(ctx, next, rootSpan);
		return instrumentRequestStartHttpServerSpan(ctx, next, handlerOptions);
	};
};
async function handleStaticRoute(ctx, next) {
	const parametrizedRoute = getParametrizedRoute(ctx);
	const requestStart = timestampInSeconds();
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
	if (locals) addNonEnumerableProperty(locals, "__bugtrack_wrapped__", true);
	const request = ctx.request;
	const isolationScope = getIsolationScope();
	const method = request.method;
	try {
		const parametrizedRoute = getParametrizedRoute(ctx);
		rootSpan.setAttributes({
			method,
			[BUGTRACK_ORIGIN]: "auto.http.astro"
		});
		if (parametrizedRoute) {
			setHttpServerSpanRouteAttribute(parametrizedRoute);
			isolationScope.setTransactionName(`${method} ${parametrizedRoute}`);
		}
		try {
			return injectMetaTagsInResponse(await next(), getMetaTagsStr({ parametrizedRoute }));
		} catch (e) {
			sendErrorToBugTrack(e);
			throw e;
		}
	} finally {
		await flushIfServerless();
	}
}
async function instrumentRequestStartHttpServerSpan(ctx, next, options) {
	const locals = ctx.locals;
	if (locals?.__bugtrack_wrapped__) return next();
	if (locals) addNonEnumerableProperty(locals, "__bugtrack_wrapped__", true);
	const request = ctx.request;
	const client = getClient();
	if (!client) return next();
	const { method, headers } = request;
	return withIsolationScope((isolationScope) => {
		return continueTrace({
			bugtrackTrace: headers?.get("bugtrack-trace") || void 0,
			baggage: headers?.get("baggage")
		}, async () => {
			getCurrentScope().setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(request) });
			if (options.trackClientIp ?? client.getDataCollectionOptions().userInfo) isolationScope.setUser({ ip_address: getClientAddress(ctx) });
			try {
				const parametrizedRoute = getParametrizedRoute(ctx);
				const source = parametrizedRoute ? "route" : "url";
				const attributes = {
					[BUGTRACK_OP]: HTTP_SERVER,
					[BUGTRACK_ORIGIN]: "auto.http.astro",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: source,
					[HTTP_REQUEST_METHOD]: method,
					method,
					[URL_FULL]: filterCollectedUrl(ctx.url.href),
					[URL_PATH]: ctx.url.pathname,
					...httpHeadersToSpanAttributes(winterCGHeadersToDict(request.headers), client.getDataCollectionOptions())
				};
				if (parametrizedRoute) attributes[HTTP_ROUTE] = parametrizedRoute;
				attributes[URL_QUERY] = filterCollectedUrlQuery(getUrlQuery(ctx.url.search));
				attributes[URL_FRAGMENT] = filterCollectedUrlFragment(getUrlFragment(ctx.url.hash));
				const transactionName = `${method} ${parametrizedRoute || ctx.url.pathname}`;
				isolationScope.setTransactionName(transactionName);
				const name = parametrizedRoute || !hasSpanStreamingEnabled(client) ? transactionName : method?.toUpperCase() || HTTP_SPAN_NAME_FALLBACK;
				return await startSpan({
					attributes,
					name
				}, async (span) => {
					try {
						const originalResponse = await next();
						if (originalResponse.status) setHttpStatus(span, originalResponse.status);
						return injectMetaTagsInResponse(originalResponse, getMetaTagsStr({ parametrizedRoute }));
					} catch (e) {
						sendErrorToBugTrack(e);
						throw e;
					}
				});
			} finally {
				await flushIfServerless();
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
	const parts = [prerenderStart === void 0 ? getTraceMetaTags() : _INTERNAL_getCacheOriginMetaTags(void 0, prerenderStart)];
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
export { handleRequest, interpolateRouteFromUrlAndParams };

//# sourceMappingURL=middleware.js.map