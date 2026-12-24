import { BUGTRACK_OP, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_PATH, URL_PATH_PARAMETER_KEY_BASE } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { getActiveSpan, getClient, getDefaultIsolationScope, getIsolationScope, getRootSpan, spanToJSON, updateSpanName } from "@bugtrack/core";
import { useBeforeLeave, useLocation, useRouteMatches } from "@solidjs/router";
import { getRequestEvent, isServer } from "@solidjs/web";
import { createEffect, merge } from "solid-js";
import { createRouterSpanUpdater, solidRouterBrowserTracingIntegration } from "../solidrouter-shared.js";
// src/solid2/solidrouter.ts
/** The router the server renders with, kept so `http.server` spans can be named when they start. */
let serverRouter;
const CLIENTS_NAMING_SERVER_SPANS = /* @__PURE__ */ new WeakSet();
/** Matches a URL path against the router, e.g. `GET /user/:id` for `GET /user/5`. */
function matchRoute(router, path, method) {
	const matches = router.match(path);
	const lastMatch = matches[matches.length - 1];
	if (!lastMatch) return;
	const route = lastMatch.pattern || "/";
	return {
		name: `${method} ${route}`,
		route,
		params: lastMatch.params
	};
}
/** Sets the route name as the transaction of the request's isolation scope, so errors in the request carry it. */
function setRequestTransactionName(name) {
	const isolationScope = getIsolationScope();
	if (isolationScope !== getDefaultIsolationScope()) isolationScope.setTransactionName(name);
}
/** Names an `http.server` span after the route its URL matched, and the request's transaction with it. */
function nameServerSpanAfterRoute(span, { name, route, params }) {
	updateSpanName(span, name);
	span.setAttributes({
		[HTTP_ROUTE]: route,
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	for (const [key, value] of Object.entries(params)) if (typeof value === "string") span.setAttribute(`${URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
	setRequestTransactionName(name);
}
/**
* Names `http.server` spans as soon as they start, so everything in the request sees the route name.
* The router is created when the app module loads, after `init` ran in `start.serverSetup`.
*/
function nameServerSpansOnStart(router) {
	serverRouter = router;
	const client = getClient();
	if (!client || CLIENTS_NAMING_SERVER_SPANS.has(client)) return;
	CLIENTS_NAMING_SERVER_SPANS.add(client);
	client.on("spanStart", (span) => {
		const { attributes } = spanToJSON(span);
		const path = attributes?.[URL_PATH];
		if (!serverRouter || attributes?.[BUGTRACK_OP] !== HTTP_SERVER || typeof path !== "string") return;
		const method = attributes[HTTP_REQUEST_METHOD];
		const match = matchRoute(serverRouter, path, typeof method === "string" ? method : "GET");
		if (match) nameServerSpanAfterRoute(span, match);
	});
}
/**
* Names the request after the matched route while the page renders, and its `http.server` span if there is one.
* Covers setups without tracing, which have no span, and the case where `init` ran after the router was created.
*/
function nameServerRequestOnRender(router, url) {
	const request = getRequestEvent()?.request;
	const requestUrl = request?.url ?? url;
	if (!requestUrl) return;
	const match = matchRoute(router, requestUrl, request?.method ?? "GET");
	if (!match) return;
	const activeSpan = getActiveSpan();
	const rootSpan = activeSpan && getRootSpan(activeSpan);
	if (rootSpan && spanToJSON(rootSpan).attributes?.[BUGTRACK_OP] === HTTP_SERVER) nameServerSpanAfterRoute(rootSpan, match);
	else setRequestTransactionName(match.name);
}
/**
* Instruments a Solid Router 2 instance (the return value of `createRouter`) to create navigation spans
* and name pageload and navigation spans after the matched route. On the server, it names the
* `http.server` span after the matched route.
*
* The returned router keeps every property of the original instance (`match`, `paths`, ...).
*/
function withBugTrackRouterRouting(Router) {
	if (isServer) nameServerSpansOnStart(Router);
	return new Proxy(Router, { apply(target, thisArg, [props]) {
		if (isServer) {
			nameServerRequestOnRender(target, props.url);
			return Reflect.apply(target, thisArg, [props]);
		}
		const userRoot = props.children;
		const children = (sectionProps) => {
			const spanUpdater = createRouterSpanUpdater();
			useBeforeLeave(({ to }) => {
				spanUpdater.onBeforeLeave(to);
			});
			const location = useLocation();
			const matches = useRouteMatches();
			createEffect(() => ({
				location: {
					pathname: location.pathname,
					search: location.search,
					hash: location.hash
				},
				matches: matches()
			}), ({ location, matches }) => {
				spanUpdater.onRouteChange(location, matches);
			}, { transparent: true });
			return userRoot ? userRoot(sectionProps) : sectionProps.children;
		};
		return Reflect.apply(target, thisArg, [merge(props, { children })]);
	} });
}
export { solidRouterBrowserTracingIntegration, withBugTrackRouterRouting };

//# sourceMappingURL=solidrouter.js.map