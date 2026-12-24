let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
let _bugtrack_core = require("@bugtrack/core");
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
	const opts = (0, _bugtrack_cloudflare._INTERNAL_getFinalOptions)({ ...options }, getBindings?.());
	(0, _bugtrack_core.applySdkMetadata)(opts, "astro", ["astro", "cloudflare"]);
	(0, _bugtrack_cloudflare.setAsyncLocalStorageAsyncContextStrategy)();
	return (0, _bugtrack_cloudflare._INTERNAL_init)(opts);
}
exports.init = init;
exports.setBindingsGetter = setBindingsGetter;

//# sourceMappingURL=sdk.js.map