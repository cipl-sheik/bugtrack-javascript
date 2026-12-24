let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
// src/sdk.ts
/**
* Initializes the Solid SDK
*/
function init(options) {
	const opts = { ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) };
	(0, _bugtrack_core.applySdkMetadata)(opts, "solid");
	return (0, _bugtrack_browser.init)(opts);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map