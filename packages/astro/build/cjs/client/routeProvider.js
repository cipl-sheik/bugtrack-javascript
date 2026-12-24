let _bugtrack_browser = require("@bugtrack/browser");
// src/client/routeProvider.ts
/**
* Reads the parameterized route the Astro middleware injects into the document it rendered.
*/
function readRouteNameFromMeta() {
	const content = _bugtrack_browser.WINDOW.document?.querySelector("meta[name=bugtrack-route-name]")?.getAttribute("content");
	if (!content) return;
	try {
		return decodeURIComponent(content);
	} catch {
		return;
	}
}
/**
* A route provider backed by the `bugtrack-route-name` meta tag the Astro middleware injects.
*
* Unlike a manifest-backed provider this is not a matcher: the document only ever describes the page
* it rendered, so a URL other than the current one resolves to `undefined` rather than a guess.
*
* The tag does track client-side navigations. Astro's `ClientRouter` swaps it during
* `astro:after-swap`, at the same moment `location` changes, so reading it per call stays correct
* across soft navigations and back/forward. It is only stale *during* a navigation, before the swap,
* which is why `resolveRoute` refuses to answer for anything but the current path.
*/
function createAstroRouteProvider() {
	const isCurrentPath = (url) => url.pathname === _bugtrack_browser.WINDOW.location?.pathname;
	return {
		resolveRoute: (url) => isCurrentPath(url) ? readRouteNameFromMeta() : void 0,
		resolveCurrentRoute: readRouteNameFromMeta
	};
}
exports.createAstroRouteProvider = createAstroRouteProvider;

//# sourceMappingURL=routeProvider.js.map