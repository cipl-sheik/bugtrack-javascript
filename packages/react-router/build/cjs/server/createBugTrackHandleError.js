let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
// src/server/createBugTrackHandleError.ts
/**
* A complete BugTrack-instrumented handleError implementation that handles error reporting
*
* @returns A BugTrack-instrumented handleError function
*/
function createBugTrackHandleError({ logErrors = false }) {
	return async function handleError(error, args) {
		if (!args.request.signal.aborted) {
			(0, _bugtrack_core.captureException)(error, { mechanism: {
				type: "react-router",
				handled: false
			} });
			if (logErrors) console.error(error);
			try {
				await (0, _bugtrack_core_server.flushIfServerless)();
			} catch {}
		}
	};
}
exports.createBugTrackHandleError = createBugTrackHandleError;

//# sourceMappingURL=createBugTrackHandleError.js.map