import { WINDOW, browserTracingIntegration as browserTracingIntegration$1, startBrowserTracingPageLoadSpan } from "@bugtrack/browser";
import { PAGELOAD_SPAN_NAME_FALLBACK, debug, defineIntegration, hasSpanStreamingEnabled } from "@bugtrack/core";
import { _INTERNAL_withCacheOrigin } from "@bugtrack/core/browser";
import { DEBUG_BUILD } from "../debug-build.js";
import { BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
// src/client/browserTracingIntegration.ts
/**
* Returns the value of a meta-tag
*/
function getMetaContent(metaName) {
	return (WINDOW.document?.querySelector(`meta[name=${metaName}]`))?.getAttribute("content") || void 0;
}
function _browserTracingIntegration(options = {}) {
	const integration = browserTracingIntegration$1({
		...options,
		instrumentPageLoad: false
	});
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup?.(client);
			if (WINDOW.location) {
				if (options.instrumentPageLoad != false) {
					const { name, source } = getPageloadSpanName(client);
					startBrowserTracingPageLoadSpan(client, _INTERNAL_withCacheOrigin({
						name,
						attributes: {
							[BUGTRACK_SEGMENT_NAME_SOURCE]: source,
							[BUGTRACK_ORIGIN]: "auto.pageload.astro",
							...source === "route" && { [URL_TEMPLATE]: name }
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
const browserTracingIntegration = defineIntegration(_browserTracingIntegration);
function getPageloadSpanName(client) {
	try {
		const routeNameFromMetaTags = getMetaContent("bugtrack-route-name");
		if (routeNameFromMetaTags) {
			const decodedRouteName = decodeURIComponent(routeNameFromMetaTags);
			DEBUG_BUILD && debug.log(`[Tracing] Using route name from BugTrack HTML meta-tag: ${decodedRouteName}`);
			return {
				name: decodedRouteName,
				source: "route"
			};
		}
	} catch {}
	return {
		name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : WINDOW.location.pathname,
		source: "url"
	};
}
export { browserTracingIntegration };

//# sourceMappingURL=browserTracingIntegration.js.map