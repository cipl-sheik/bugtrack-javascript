const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let react = require("react");
const require_hoist_non_react_statics = require("./hoist-non-react-statics.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
react = require_runtime.__toESM(react);
// src/reactrouter.tsx
function _reactRouterV4BrowserTracingIntegration(options) {
	const integration = (0, _bugtrack_browser.browserTracingIntegration)({
		...options,
		instrumentPageLoad: false,
		instrumentNavigation: false
	});
	const { history, routes, matchPath, instrumentPageLoad = true, instrumentNavigation = true } = options;
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup(client);
			instrumentReactRouter(client, instrumentPageLoad, instrumentNavigation, history, "reactrouter_v4", routes, matchPath);
		}
	};
}
/**
* A browser tracing integration that uses React Router v4 to instrument navigations.
* Expects `history` (and optionally `routes` and `matchPath`) to be passed as options.
*/
const reactRouterV4BrowserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_reactRouterV4BrowserTracingIntegration, { libraryOptions: ["matchPath"] });
function _reactRouterV5BrowserTracingIntegration(options) {
	const integration = (0, _bugtrack_browser.browserTracingIntegration)({
		...options,
		instrumentPageLoad: false,
		instrumentNavigation: false
	});
	const { history, routes, matchPath, instrumentPageLoad = true, instrumentNavigation = true } = options;
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup(client);
			instrumentReactRouter(client, instrumentPageLoad, instrumentNavigation, history, "reactrouter_v5", routes, matchPath);
		}
	};
}
/**
* A browser tracing integration that uses React Router v5 to instrument navigations.
* Expects `history` (and optionally `routes` and `matchPath`) to be passed as options.
*/
const reactRouterV5BrowserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_reactRouterV5BrowserTracingIntegration, { libraryOptions: ["matchPath"] });
function instrumentReactRouter(client, instrumentPageLoad, instrumentNavigation, history, instrumentationName, allRoutes = [], matchPath) {
	function getInitPathName() {
		if (history.location) return history.location.pathname;
		if (_bugtrack_browser.WINDOW.location) return _bugtrack_browser.WINDOW.location.pathname;
	}
	/**
	* Normalizes a transaction name. Returns the new name as well as the
	* source of the transaction.
	*
	* @param pathname The initial pathname we normalize
	*/
	function normalizeTransactionName(pathname) {
		if (allRoutes.length === 0 || !matchPath) return [pathname, "url"];
		const branches = matchRoutes(allRoutes, pathname, matchPath);
		for (const branch of branches) if (branch.match.isExact) return [branch.match.path, "route"];
		return [pathname, "url"];
	}
	if (instrumentPageLoad) {
		const initPathName = getInitPathName();
		if (initPathName) {
			const [name, source] = normalizeTransactionName(initPathName);
			(0, _bugtrack_browser.startBrowserTracingPageLoadSpan)(client, {
				name: source === "route" || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? name : _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: `auto.pageload.react.${instrumentationName}`,
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: source,
					...source === "route" && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: name }
				}
			});
		}
	}
	if (instrumentNavigation && history.listen) history.listen((location, action) => {
		if (action && (action === "PUSH" || action === "POP")) {
			const [name, source] = normalizeTransactionName(location.pathname);
			(0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
				name: source === "route" || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? name : _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: `auto.navigation.react.${instrumentationName}`,
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: source,
					...source === "route" && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: name }
				}
			});
		}
	});
}
/**
* Matches a set of routes to a pathname
* Based on implementation from
*/
function matchRoutes(routes, pathname, matchPath, branch = []) {
	routes.some((route) => {
		const match = route.path ? matchPath(pathname, route) : branch.length ? branch[branch.length - 1].match : computeRootMatch(pathname);
		if (match) {
			branch.push({
				route,
				match
			});
			if (route.routes) matchRoutes(route.routes, pathname, matchPath, branch);
		}
		return !!match;
	});
	return branch;
}
function computeRootMatch(pathname) {
	return {
		path: "/",
		url: "/",
		params: {},
		isExact: pathname === "/"
	};
}
/**
* A higher-order component that adds BugTrack routing instrumentation to a React Router v4 or v5 `Route` component.
* When the wrapped `Route` matches, the active pageload/navigation span is renamed to the parameterized route path.
*
* The wrapped `Route` must be rendered inside a `Switch`, since the match is read from the `computedMatch` prop
* that only `Switch` passes down. For React Router v6 and later, use `wrapReactRouterRouting` instead.
*
* @example
* ```jsx
* const BugTrackRoute = BugTrack.withBugTrackRouting(Route);
*
* <Switch>
*   <BugTrackRoute path="/users/:id" component={User} />
* </Switch>
* ```
*/
function withBugTrackRouting(Route) {
	const componentDisplayName = Route.displayName || Route.name;
	const WrappedRoute = (props) => {
		if (props?.computedMatch?.isExact) {
			const route = props.computedMatch.path;
			const activeRootSpan = getActiveRootSpan();
			(0, _bugtrack_core.getCurrentScope)().setTransactionName(route);
			if (activeRootSpan) {
				activeRootSpan.updateName(route);
				activeRootSpan.setAttributes({
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
					[_bugtrack_conventions_attributes.URL_TEMPLATE]: route
				});
			}
		}
		return /* @__PURE__ */ react.createElement(Route, props);
	};
	WrappedRoute.displayName = `bugtrackRoute(${componentDisplayName})`;
	require_hoist_non_react_statics.hoistNonReactStatics(WrappedRoute, Route);
	return WrappedRoute;
}
function getActiveRootSpan() {
	const span = (0, _bugtrack_core.getActiveSpan)();
	const rootSpan = span && (0, _bugtrack_core.getRootSpan)(span);
	if (!rootSpan) return;
	const op = (0, _bugtrack_core.spanToJSON)(rootSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP];
	return op === "navigation" || op === "pageload" ? rootSpan : void 0;
}
exports.reactRouterV4BrowserTracingIntegration = reactRouterV4BrowserTracingIntegration;
exports.reactRouterV5BrowserTracingIntegration = reactRouterV5BrowserTracingIntegration;
exports.withBugTrackRouting = withBugTrackRouting;

//# sourceMappingURL=reactrouter.js.map