import { debug } from "@bugtrack/core";
import { defineNuxtPlugin } from "nuxt/app";
import { extractParametrizedRouteFromContext } from "../utils/route-extraction.js";
import { setHttpServerSpanRouteAttribute } from "@bugtrack/server-utils";
// src/runtime/plugins/route-detector-legacy.server.ts
var route_detector_legacy_server_default = defineNuxtPlugin((nuxtApp) => {
	nuxtApp.hooks.hook("app:rendered", async (renderContext) => {
		let buildTimePagesData;
		try {
			const { default: importedPagesData } = await import("#build/bugtrack--nuxt-pages-data.mjs");
			buildTimePagesData = importedPagesData || [];
			debug.log("Imported build-time pages data:", buildTimePagesData);
		} catch (error) {
			buildTimePagesData = [];
			debug.warn("Failed to import build-time pages data:", error);
		}
		const ssrContext = renderContext.ssrContext;
		const routeInfo = extractParametrizedRouteFromContext(ssrContext?.modules, ssrContext?.url || ssrContext?.event._path, buildTimePagesData);
		if (routeInfo === null) return;
		if (routeInfo.parametrizedRoute) setHttpServerSpanRouteAttribute(routeInfo.parametrizedRoute);
	});
});
export { route_detector_legacy_server_default as default };
