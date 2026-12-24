Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_instrumentation = require("./reactrouter-compat-utils/instrumentation.js");
let _bugtrack_core = require("@bugtrack/core");
let react_router = require("react-router");
require("./reactrouter-compat-utils/index.js");
const require_reactrouter_compat = require("./reactrouter.compat.js");
// src/react-router.ts
function _reactRouterBrowserTracingIntegration(options = {}) {
	return require_reactrouter_compat.reactRouterBrowserTracingIntegration({
		useLocation: react_router.useLocation,
		useNavigationType: react_router.useNavigationType,
		createRoutesFromChildren: react_router.createRoutesFromChildren,
		matchRoutes: react_router.matchRoutes,
		...options
	});
}
/**
* A browser tracing integration for React Router v6, v7 and v8.
*
* Unlike {@link reactRouterBrowserTracingIntegration} exported from `@bugtrack/react`, this variant pulls the
* required router hooks (`useLocation`, `useNavigationType`, `createRoutesFromChildren` and `matchRoutes`)
* directly from `react-router`, so you don't have to pass them in:
*
* ```ts
* import { reactRouterBrowserTracingIntegration } from '@bugtrack/react/react-router';
*
* BugTrack.init({ integrations: [reactRouterBrowserTracingIntegration()] });
* ```
*
* Any of the hooks can still be overridden via `options` (e.g. to supply the `react-router-dom` versions in v6).
*
* This requires `react-router` to be resolvable (it is declared as an optional peer dependency). If you are on
* React Router v6 with only `react-router-dom` installed, either add `react-router` as a dependency or import
* `reactRouterBrowserTracingIntegration` from `@bugtrack/react` and pass the hooks explicitly.
*/
const reactRouterBrowserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_reactRouterBrowserTracingIntegration, { libraryOptions: require_instrumentation.REACT_ROUTER_LIBRARY_OPTIONS });
exports.reactRouterBrowserTracingIntegration = reactRouterBrowserTracingIntegration;
exports.wrapCreateBrowserRouter = require_reactrouter_compat.wrapCreateBrowserRouter;
exports.wrapCreateMemoryRouter = require_reactrouter_compat.wrapCreateMemoryRouter;
exports.wrapReactRouterRouting = require_reactrouter_compat.wrapReactRouterRouting;
exports.wrapUseRoutes = require_reactrouter_compat.wrapUseRoutes;

//# sourceMappingURL=react-router.js.map