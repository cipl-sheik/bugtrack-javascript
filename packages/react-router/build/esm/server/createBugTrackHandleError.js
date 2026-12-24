import { captureException } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
// src/server/createBugTrackHandleError.ts
/**
* A complete BugTrack-instrumented handleError implementation that handles error reporting
*
* @returns A BugTrack-instrumented handleError function
*/
function createBugTrackHandleError({ logErrors = false }) {
	return async function handleError(error, args) {
		if (!args.request.signal.aborted) {
			captureException(error, { mechanism: {
				type: "react-router",
				handled: false
			} });
			if (logErrors) console.error(error);
			try {
				await flushIfServerless();
			} catch {}
		}
	};
}
export { createBugTrackHandleError };

//# sourceMappingURL=createBugTrackHandleError.js.map