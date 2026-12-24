import { init as init$1 } from "@bugtrack/browser";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
// src/client/sdk.ts
/**
* Initializes the BugTrack Effect SDK for browser clients.
*
* @param options - Configuration options for the SDK
* @returns The initialized BugTrack client, or undefined if initialization failed
*/
function init(options) {
	const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
	applySdkMetadata(opts, "effect", ["effect", "browser"]);
	return init$1(opts);
}
export { init };

//# sourceMappingURL=sdk.js.map