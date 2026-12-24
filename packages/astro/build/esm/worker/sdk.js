import { _INTERNAL_getFinalOptions, _INTERNAL_init, setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/cloudflare";
import { applySdkMetadata } from "@bugtrack/core";
// src/worker/sdk.ts
let getBindings;
/**
* Sets where `init` reads the Worker's bindings from. Only the `workerd` entry can import them.
*/
function setBindingsGetter(getter) {
	getBindings = getter;
}
/**
* Initializes the BugTrack Astro SDK on Cloudflare Workers and Pages.
*/
function init(options) {
	const opts = _INTERNAL_getFinalOptions({ ...options }, getBindings?.());
	applySdkMetadata(opts, "astro", ["astro", "cloudflare"]);
	setAsyncLocalStorageAsyncContextStrategy();
	return _INTERNAL_init(opts);
}
export { init, setBindingsGetter };

//# sourceMappingURL=sdk.js.map