import { REACT_ROUTER_LIBRARY_OPTIONS, createReactRouterV6CompatibleTracingIntegration, createV6CompatibleWithBugTrackReactRouterRouting, createV6CompatibleWrapCreateBrowserRouter, createV6CompatibleWrapCreateMemoryRouter, createV6CompatibleWrapUseRoutes } from "./reactrouter-compat-utils/instrumentation.js";
import { defineIntegration } from "@bugtrack/core";
import "./reactrouter-compat-utils/index.js";
// src/reactrouter.compat.tsx
function _reactRouterBrowserTracingIntegration(options) {
	return createReactRouterV6CompatibleTracingIntegration(options, "");
}
/**
* A browser tracing integration that uses React Router to instrument navigations.
* Expects `useEffect`, `useLocation`, `useNavigationType`, `createRoutesFromChildren` and `matchRoutes` to be passed as options.
*
* Works with React Router v6+.
*/
const reactRouterBrowserTracingIntegration = defineIntegration(_reactRouterBrowserTracingIntegration, { libraryOptions: REACT_ROUTER_LIBRARY_OPTIONS });
/**
* A higher-order component that adds BugTrack routing instrumentation to a React Router Route component.
* This is used to automatically capture route changes as transactions.
*
* Works with React Router v6+.
*/
function wrapReactRouterRouting(routes) {
	return createV6CompatibleWithBugTrackReactRouterRouting(routes, "");
}
/**
* A wrapper function that adds BugTrack routing instrumentation to a React Router createBrowserRouter function.
* This is used to automatically capture route changes as transactions when using the createBrowserRouter API.
*
* Works with React Router v6+.
*/
function wrapCreateBrowserRouter(createRouterFunction) {
	return createV6CompatibleWrapCreateBrowserRouter(createRouterFunction, "");
}
/**
* A wrapper function that adds BugTrack routing instrumentation to a React Router createMemoryRouter function.
* This is used to automatically capture route changes as transactions when using the createMemoryRouter API.
* The difference between createBrowserRouter and createMemoryRouter is that with createMemoryRouter,
* optional `initialEntries` are also taken into account.
*
* Works with React Router v6+.
*/
function wrapCreateMemoryRouter(createMemoryRouterFunction) {
	return createV6CompatibleWrapCreateMemoryRouter(createMemoryRouterFunction, "");
}
/**
* A wrapper function that adds BugTrack routing instrumentation to a React Router useRoutes hook.
* This is used to automatically capture route changes as transactions when using the useRoutes hook.
*
* Works with React Router v6+.
*/
function wrapUseRoutes(origUseRoutes) {
	return createV6CompatibleWrapUseRoutes(origUseRoutes, "");
}
export { reactRouterBrowserTracingIntegration, wrapCreateBrowserRouter, wrapCreateMemoryRouter, wrapReactRouterRouting, wrapUseRoutes };

//# sourceMappingURL=reactrouter.compat.js.map