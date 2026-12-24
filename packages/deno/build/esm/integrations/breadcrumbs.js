import { addBreadcrumb, consoleSandbox, defineIntegration, getClient, getEventDescription } from "@bugtrack/core";
// src/integrations/breadcrumbs.ts
const INTEGRATION_NAME = "Breadcrumbs";
/**
* Note: This `breadcrumbsIntegration` is almost the same as the one from @bugtrack/browser.
* The Deno-version does not support browser-specific APIs like dom, xhr and history.
*/
const _breadcrumbsIntegration = ((options = {}) => {
	if ("fetch" in options) consoleSandbox(() => {
		console.warn("[BugTrack] `breadcrumbsIntegration({ fetch })` is deprecated and no longer has any effect. Fetch breadcrumbs are recorded by `fetchIntegration`; disable them with `fetchIntegration({ breadcrumbs: false })`.");
	});
	const _options = {
		bugtrack: true,
		...options
	};
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (_options.bugtrack) client.on("beforeSendEvent", _getBugTrackBreadcrumbHandler(client));
		}
	};
});
/**
* Records a breadcrumb for each event that BugTrack sends. Console breadcrumbs come from `consoleIntegration`.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.breadcrumbsIntegration(),
*   ],
* })
* ```
*/
const breadcrumbsIntegration = defineIntegration(_breadcrumbsIntegration);
/**
* Adds a breadcrumb for BugTrack events or transactions if this option is enabled.
*
*/
function _getBugTrackBreadcrumbHandler(client) {
	return function addBugTrackBreadcrumb(event) {
		if (getClient() !== client) return;
		addBreadcrumb({
			category: `bugtrack.${event.type === "transaction" ? "transaction" : "event"}`,
			event_id: event.event_id,
			level: event.level,
			message: getEventDescription(event)
		}, { event });
	};
}
export { breadcrumbsIntegration };

//# sourceMappingURL=breadcrumbs.js.map