import { defineNuxtPlugin } from "nuxt/app";
import { reportNuxtError } from "../utils.js";
import { isIgnoredNuxtError } from "../utils/isIgnoredNuxtError.js";
// src/runtime/plugins/error-boundary.server.ts
var error_boundary_server_default = defineNuxtPlugin((nuxtApp) => {
	const caught = [];
	nuxtApp.hook("vue:error", (error, instance, info) => {
		if (!isIgnoredNuxtError(error)) caught.push({
			error,
			instance,
			info
		});
	});
	nuxtApp.hook("app:rendered", () => {
		if (!nuxtApp.payload.error) caught.forEach(reportNuxtError);
	});
});
export { error_boundary_server_default as default };
