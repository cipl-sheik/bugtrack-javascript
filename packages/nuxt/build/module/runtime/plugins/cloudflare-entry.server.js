import { getIsolationScope, stripUrlQueryAndFragment } from "@bugtrack/core";
import { markCloudflareEntryWrapped } from "../utils/cloudflare-entry.js";
// src/runtime/plugins/cloudflare-entry.server.ts
var cloudflare_entry_server_default = ((nitroApp) => {
	markCloudflareEntryWrapped();
	nitroApp.hooks.hook("request", (event) => {
		const { req, url } = event;
		const method = event.method ?? req?.method;
		const path = event.path ?? url?.pathname;
		getIsolationScope().setTransactionName(`${method} ${stripUrlQueryAndFragment(path)}`);
	});
});
export { cloudflare_entry_server_default as default };
