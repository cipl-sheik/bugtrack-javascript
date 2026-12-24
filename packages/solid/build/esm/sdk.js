import { init as init$1 } from "@bugtrack/browser";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
// src/sdk.ts
/**
* Initializes the Solid SDK
*/
function init(options) {
	const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
	applySdkMetadata(opts, "solid");
	return init$1(opts);
}
export { init };

//# sourceMappingURL=sdk.js.map