const require_sdk = require("./sdk.js");
// src/server/handle.ts
/**
* Actual implementation in ../worker/handle.ts
*
* This handler initializes the BugTrack Node(!) SDK with the passed options. This is necessary to get
* the SDK configured for cloudflare working in dev mode.
*
* @return version of initCLoudflareBugTrackHandle that is called via node/server entry point
*/
function initCloudflareBugTrackHandle(options) {
	let bugtrackInitialized = false;
	return ({ event, resolve }) => {
		if (!bugtrackInitialized) {
			bugtrackInitialized = true;
			require_sdk.init(options);
		}
		return resolve(event);
	};
}
exports.initCloudflareBugTrackHandle = initCloudflareBugTrackHandle;

//# sourceMappingURL=handle.js.map