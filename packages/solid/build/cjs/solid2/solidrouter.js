Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _solidjs_router = require("@solidjs/router");
let _solidjs_web = require("@solidjs/web");
let solid_js = require("solid-js");
const require_solidrouter_shared = require("../solidrouter-shared.js");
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
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	if (isolationScope !== (0, _bugtrack_core.getDefaultIsolationScope)()) isolationScope.setTransactionName(name);
}
/** Names an `http.server` span after the route its URL matched, and the request's transaction with it. */
function nameServerSpanAfterRoute(span, { name, route, params }) {
	(0, _bugtrack_core.updateSpanName)(span, name);
	span.setAttributes({
		[_bugtrack_conventions_attributes.HTTP_ROUTE]: route,
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	for (const [key, value] of Object.entries(params)) if (typeof value === "string") span.setAttribute(`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
	setRequestTransactionName(name);
}
/**
* Names `http.server` spans as soon as they start, so everything in the request sees the route name.
* The router is created when the app module loads, after `init` ran in `start.serverSetup`.
*/
function nameServerSpansOnStart(router) {
	serverRouter = router;
	const client = (0, _bugtrack_core.getClient)();
	if (!client || CLIENTS_NAMING_SERVER_SPANS.has(client)) return;
	CLIENTS_NAMING_SERVER_SPANS.add(client);
	client.on("spanStart", (span) => {
		const { attributes } = (0, _bugtrack_core.spanToJSON)(span);
		const path = attributes?.[_bugtrack_conventions_attributes.URL_PATH];
		if (!serverRouter || attributes?.[_bugtrack_conventions_attributes.BUGTRACK_OP] !== _bugtrack_conventions_op.HTTP_SERVER || typeof path !== "string") return;
		const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD];
		const match = matchRoute(serverRouter, path, typeof method === "string" ? method : "GET");
		if (match) nameServerSpanAfterRoute(span, match);
	});
}
/**
* Names the request after the matched route while the page renders, and its `http.server` span if there is one.
* Covers setups without tracing, which have no span, and the case where `init` ran after the router was created.
*/
function nameServerRequestOnRender(router, url) {
	const request = (0, _solidjs_web.getRequestEvent)()?.request;
	const requestUrl = request?.url ?? url;
	if (!requestUrl) return;
	const match = matchRoute(router, requestUrl, request?.method ?? "GET");
	if (!match) return;
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	const rootSpan = activeSpan && (0, _bugtrack_core.getRootSpan)(activeSpan);
	if (rootSpan && (0, _bugtrack_core.spanToJSON)(rootSpan).attributes?.[_bugtrack_conventions_attributes.BUGTRACK_OP] === _bugtrack_conventions_op.HTTP_SERVER) nameServerSpanAfterRoute(rootSpan, match);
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
	if (_solidjs_web.isServer) nameServerSpansOnStart(Router);
	return new Proxy(Router, { apply(target, thisArg, [props]) {
		if (_solidjs_web.isServer) {
			nameServerRequestOnRender(target, props.url);
			return Reflect.apply(target, thisArg, [props]);
		}
		const userRoot = props.children;
		const children = (sectionProps) => {
			const spanUpdater = require_solidrouter_shared.createRouterSpanUpdater();
			(0, _solidjs_router.useBeforeLeave)(({ to }) => {
				spanUpdater.onBeforeLeave(to);
			});
			const location = (0, _solidjs_router.useLocation)();
			const matches = (0, _solidjs_router.useRouteMatches)();
			(0, solid_js.createEffect)(() => ({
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
		return Reflect.apply(target, thisArg, [(0, solid_js.merge)(props, { children })]);
	} });
}
exports.solidRouterBrowserTracingIntegration = require_solidrouter_shared.solidRouterBrowserTracingIntegration;
exports.withBugTrackRouterRouting = withBugTrackRouterRouting;

//# sourceMappingURL=solidrouter.js.map