let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
// src/sdk.ts
/**
* Inits the BugTrack Gatsby SDK.
*/
function init(options) {
	(0, _bugtrack_core.applySdkMetadata)(options, "gatsby");
	return (0, _bugtrack_react.init)({ ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) });
}
exports.init = init;

//# sourceMappingURL=sdk.js.map