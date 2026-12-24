import { captureException } from "@bugtrack/core";
import { defineNuxtPlugin } from "nuxt/app";
import { isIgnoredNuxtError } from "../utils/isIgnoredNuxtError.js";
// src/runtime/plugins/render-error.server.ts
var render_error_server_default = defineNuxtPlugin((nuxtApp) => {
	nuxtApp.hook("app:rendered", ({ ssrContext }) => {
		const error = ssrContext?.payload.error;
		if (!error || ssrContext.error || isIgnoredNuxtError(error)) return;
		captureException(error, { mechanism: {
			handled: false,
			type: "auto.function.nuxt.render"
		} });
	});
});
export { render_error_server_default as default };
