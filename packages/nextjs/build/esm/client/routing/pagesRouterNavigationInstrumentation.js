import { NAVIGATION_SPAN_NAME_FALLBACK, hasSpanStreamingEnabled, stripUrlQueryAndFragment } from "@bugtrack/core";
import { getAbsoluteUrl, startBrowserTracingNavigationSpan } from "@bugtrack/react";
import RouterImport from "next/router";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION } from "@bugtrack/conventions/op";
import { getNextRouteFromPathname } from "./pagesRouterRoutingInstrumentation.js";
// src/client/routing/pagesRouterNavigationInstrumentation.ts
const Router = RouterImport.events ? RouterImport : RouterImport.default;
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
		const strippedNavigationTarget = stripUrlQueryAndFragment(navigationTarget);
		const matchedRoute = getNextRouteFromPathname(strippedNavigationTarget);
		let newLocation;
		let spanSource;
		if (matchedRoute) {
			newLocation = matchedRoute;
			spanSource = "route";
		} else {
			newLocation = strippedNavigationTarget;
			spanSource = "url";
		}
		startBrowserTracingNavigationSpan(client, {
			name: spanSource === "route" || !hasSpanStreamingEnabled(client) ? newLocation : NAVIGATION_SPAN_NAME_FALLBACK,
			attributes: {
				[BUGTRACK_OP]: NAVIGATION,
				[BUGTRACK_ORIGIN]: "auto.navigation.nextjs.pages_router_instrumentation",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: spanSource,
				...spanSource === "route" && { [URL_TEMPLATE]: newLocation }
			}
		}, { url: getAbsoluteUrl(navigationTarget) });
	});
}
export { pagesRouterInstrumentNavigation };

//# sourceMappingURL=pagesRouterNavigationInstrumentation.js.map