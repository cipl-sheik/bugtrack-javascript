let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
const require_debug_build = require("../debug-build.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/client/browserTracingIntegration.ts
/**
* Returns the value of a meta-tag
*/
function getMetaContent(metaName) {
	return (_bugtrack_browser.WINDOW.document?.querySelector(`meta[name=${metaName}]`))?.getAttribute("content") || void 0;
}
function _browserTracingIntegration(options = {}) {
	const integration = (0, _bugtrack_browser.browserTracingIntegration)({
		...options,
		instrumentPageLoad: false
	});
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup?.(client);
			if (_bugtrack_browser.WINDOW.location) {
				if (options.instrumentPageLoad != false) {
					const { name, source } = getPageloadSpanName(client);
					(0, _bugtrack_browser.startBrowserTracingPageLoadSpan)(client, (0, _bugtrack_core_browser._INTERNAL_withCacheOrigin)({
						name,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: source,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.astro",
							...source === "route" && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: name }
						}
					}, "static"));
				}
			}
		}
	};
}
/**
* Traces pageloads and navigations in Astro apps, with spans named after the route.
*/
const browserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_browserTracingIntegration);
function getPageloadSpanName(client) {
	try {
		const routeNameFromMetaTags = getMetaContent("bugtrack-route-name");
		if (routeNameFromMetaTags) {
			const decodedRouteName = decodeURIComponent(routeNameFromMetaTags);
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log(`[Tracing] Using route name from BugTrack HTML meta-tag: ${decodedRouteName}`);
			return {
				name: decodedRouteName,
				source: "route"
			};
		}
	} catch {}
	return {
		name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : _bugtrack_browser.WINDOW.location.pathname,
		source: "url"
	};
}
exports.browserTracingIntegration = browserTracingIntegration;

//# sourceMappingURL=browserTracingIntegration.js.map