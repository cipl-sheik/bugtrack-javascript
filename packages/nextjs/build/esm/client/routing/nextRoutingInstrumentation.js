import { WINDOW } from "@bugtrack/react";
import { appRouterInstrumentNavigation } from "./appRouterRoutingInstrumentation.js";
import { appRouterInstrumentPageLoad } from "./appRouterPageloadInstrumentation.js";
import { pagesRouterInstrumentNavigation } from "./pagesRouterNavigationInstrumentation.js";
import { pagesRouterInstrumentPageLoad } from "./pagesRouterRoutingInstrumentation.js";
// src/client/routing/nextRoutingInstrumentation.ts
/**
* Instruments the Next.js Client Router for page loads.
*/
function nextRouterInstrumentPageLoad(client) {
	if (!WINDOW.document.getElementById("__NEXT_DATA__")) appRouterInstrumentPageLoad(client);
	else pagesRouterInstrumentPageLoad(client);
}
/**
* Instruments the Next.js Client Router for navigation.
*/
function nextRouterInstrumentNavigation(client) {
	if (!WINDOW.document.getElementById("__NEXT_DATA__")) appRouterInstrumentNavigation(client);
	else if (process.env._bugtrackHasPagesRouter !== "false") pagesRouterInstrumentNavigation(client);
}
export { nextRouterInstrumentNavigation, nextRouterInstrumentPageLoad };

//# sourceMappingURL=nextRoutingInstrumentation.js.map