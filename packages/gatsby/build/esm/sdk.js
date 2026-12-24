import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { init as init$1 } from "@bugtrack/react";
// src/sdk.ts
/**
* Inits the BugTrack Gatsby SDK.
*/
function init(options) {
	applySdkMetadata(options, "gatsby");
	return init$1({ ..._INTERNAL_captureOptionsSetByUser(options) });
}
export { init };

//# sourceMappingURL=sdk.js.map