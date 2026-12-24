let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
// src/client/sdk.ts
/**
* Initializes the BugTrack Effect SDK for browser clients.
*
* @param options - Configuration options for the SDK
* @returns The initialized BugTrack client, or undefined if initialization failed
*/
function init(options) {
	const opts = { ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) };
	(0, _bugtrack_core.applySdkMetadata)(opts, "effect", ["effect", "browser"]);
	return (0, _bugtrack_browser.init)(opts);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map