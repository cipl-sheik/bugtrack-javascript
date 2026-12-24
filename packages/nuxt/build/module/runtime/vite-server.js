import { useServerHooks } from "nuxt/server";
import { addBugTrackTracingMetaTags } from "./utils.js";
// src/runtime/vite-server.ts
useServerHooks().hook("render:html", (html) => {
	addBugTrackTracingMetaTags(html.head);
});
