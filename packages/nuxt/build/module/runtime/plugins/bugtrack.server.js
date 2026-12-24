import { bugtrackCaptureErrorHook } from "../hooks/captureErrorHook.js";
import { addBugTrackPageMetaTags, recordRequestStart } from "../utils/pageMetaTags.js";
// src/runtime/plugins/bugtrack.server.ts
var bugtrack_server_default = ((nitroApp) => {
	nitroApp.hooks.hook("error", bugtrackCaptureErrorHook);
	nitroApp.hooks.hook("request", recordRequestStart);
	nitroApp.hooks.hook("render:html", (html, { event }) => {
		addBugTrackPageMetaTags(html.head, event);
	});
});
export { bugtrack_server_default as default };
