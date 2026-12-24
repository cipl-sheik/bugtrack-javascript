const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
let next_router = require("next/router");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_pagesRouterRoutingInstrumentation = require("./pagesRouterRoutingInstrumentation.js");
next_router = require_runtime.__toESM(next_router);
// src/client/routing/pagesRouterNavigationInstrumentation.ts
const Router = next_router.default.events ? next_router.default : next_router.default.default;
/**
* Instruments the Next.js pages router for navigation.
* Only supported for client side routing. Works for Next >= 10.
*
* Leverages the SingletonRouter from the `next/router` to
* generate pageload/navigation transactions and parameterize
* transaction names.
*/
function pagesRouterInstrumentNavigation(client) {
	Router.events.on("routeChangeStart", (navigationTarget) => {
		const strippedNavigationTarget = (0, _bugtrack_core.stripUrlQueryAndFragment)(navigationTarget);
		const matchedRoute = require_pagesRouterRoutingInstrumentation.getNextRouteFromPathname(strippedNavigationTarget);
		let newLocation;
		let spanSource;
		if (matchedRoute) {
			newLocation = matchedRoute;
			spanSource = "route";
		} else {
			newLocation = strippedNavigationTarget;
			spanSource = "url";
		}
		(0, _bugtrack_react.startBrowserTracingNavigationSpan)(client, {
			name: spanSource === "route" || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? newLocation : _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.nextjs.pages_router_instrumentation",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: spanSource,
				...spanSource === "route" && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: newLocation }
			}
		}, { url: (0, _bugtrack_react.getAbsoluteUrl)(navigationTarget) });
	});
}
exports.pagesRouterInstrumentNavigation = pagesRouterInstrumentNavigation;

//# sourceMappingURL=pagesRouterNavigationInstrumentation.js.map