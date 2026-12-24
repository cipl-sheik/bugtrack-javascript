import { PAGELOAD } from "@bugtrack/conventions/op";
import { GLOBAL_OBJ, getClient } from "@bugtrack/core";
import { _INTERNAL_withCacheOrigin } from "@bugtrack/core/browser";
import { _INTERNAL_createVueRouteProvider, browserTracingIntegration, getRouteProvider, setRouteProvider, vueIntegration } from "@bugtrack/vue";
import { defineNuxtPlugin } from "nuxt/app";
import { reportNuxtError } from "../utils.js";
import { isIgnoredNuxtError } from "../utils/isIgnoredNuxtError.js";
// src/runtime/plugins/bugtrack.client.ts
var bugtrack_client_default = defineNuxtPlugin({
	name: "bugtrack-client-integrations",
	dependsOn: ["bugtrack-client-config"],
	async setup(nuxtApp) {
		const client = getClient();
		if (client && "$router" in nuxtApp && !getRouteProvider(client)) setRouteProvider(_INTERNAL_createVueRouteProvider(() => nuxtApp.$router), client);
		if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) {
			const bugtrackClient = getClient();
			if (bugtrackClient && "$router" in nuxtApp) bugtrackClient.addIntegration(browserTracingIntegration({
				router: nuxtApp.$router,
				routeLabel: "path",
				beforeStartSpan: (options) => options.op === PAGELOAD && nuxtApp.payload.serverRendered === true ? _INTERNAL_withCacheOrigin(options, "static") : options
			}));
		}
		nuxtApp.hook("app:created", (vueApp) => {
			const bugtrackClient = getClient();
			if (bugtrackClient) bugtrackClient.addIntegration(vueIntegration({
				...GLOBAL_OBJ._bugtrackNuxtVueIntegrationOptions,
				app: vueApp,
				attachErrorHandler: false
			}));
		});
		nuxtApp.hook("app:error", (error) => {
			if (isIgnoredNuxtError(error)) return;
			setTimeout(() => {
				reportNuxtError({ error });
			});
		});
		nuxtApp.hook("vue:error", (error, instance, info) => {
			if (isIgnoredNuxtError(error)) return;
			setTimeout(() => {
				reportNuxtError({
					error,
					instance,
					info
				});
			});
		});
	}
});
export { bugtrack_client_default as default };
