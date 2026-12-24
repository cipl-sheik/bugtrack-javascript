let _bugtrack_react = require("@bugtrack/react");
const require_appRouterRoutingInstrumentation = require("./appRouterRoutingInstrumentation.js");
const require_appRouterPageloadInstrumentation = require("./appRouterPageloadInstrumentation.js");
const require_pagesRouterNavigationInstrumentation = require("./pagesRouterNavigationInstrumentation.js");
const require_pagesRouterRoutingInstrumentation = require("./pagesRouterRoutingInstrumentation.js");
// src/client/routing/nextRoutingInstrumentation.ts
/**
* Instruments the Next.js Client Router for page loads.
*/
function nextRouterInstrumentPageLoad(client) {
	if (!_bugtrack_react.WINDOW.document.getElementById("__NEXT_DATA__")) require_appRouterPageloadInstrumentation.appRouterInstrumentPageLoad(client);
	else require_pagesRouterRoutingInstrumentation.pagesRouterInstrumentPageLoad(client);
}
/**
* Instruments the Next.js Client Router for navigation.
*/
function nextRouterInstrumentNavigation(client) {
	if (!_bugtrack_react.WINDOW.document.getElementById("__NEXT_DATA__")) require_appRouterRoutingInstrumentation.appRouterInstrumentNavigation(client);
	else if (process.env._bugtrackHasPagesRouter !== "false") require_pagesRouterNavigationInstrumentation.pagesRouterInstrumentNavigation(client);
}
exports.nextRouterInstrumentNavigation = nextRouterInstrumentNavigation;
exports.nextRouterInstrumentPageLoad = nextRouterInstrumentPageLoad;

//# sourceMappingURL=nextRoutingInstrumentation.js.map