const require_asyncContextStrategy = require("./utils/asyncContextStrategy.js");
const require_instrumentEmail = require("./instrumentations/worker/instrumentEmail.js");
const require_instrumentFetch = require("./instrumentations/worker/instrumentFetch.js");
const require_instrumentQueue = require("./instrumentations/worker/instrumentQueue.js");
const require_instrumentScheduled = require("./instrumentations/worker/instrumentScheduled.js");
const require_instrumentTail = require("./instrumentations/worker/instrumentTail.js");
const require_isCloudflareClass = require("./utils/isCloudflareClass.js");
const require_instrumentWorkerEntrypoint = require("./instrumentations/instrumentWorkerEntrypoint.js");
// src/withBugTrack.ts
/**
* Wrapper for Cloudflare handlers.
*
* Initializes the SDK and wraps the handler with BugTrack instrumentation.
*
* Automatically instruments the `fetch` method of the handler.
*
* @param optionsCallback Function that returns the options for the SDK initialization.
* @param handler {ExportedHandler} The handler to wrap.
* @returns The wrapped handler.
*/
function withBugTrack(optionsCallback, handler) {
	if (require_isCloudflareClass.isCloudflareClass(handler, "WorkerEntrypoint")) return require_instrumentWorkerEntrypoint.instrumentWorkerEntrypoint(optionsCallback, handler);
	require_asyncContextStrategy.setAsyncLocalStorageAsyncContextStrategyForWorker();
	try {
		require_instrumentFetch.instrumentExportedHandlerFetch(handler, optionsCallback);
		require_instrumentScheduled.instrumentExportedHandlerScheduled(handler, optionsCallback);
		require_instrumentEmail.instrumentExportedHandlerEmail(handler, optionsCallback);
		require_instrumentQueue.instrumentExportedHandlerQueue(handler, optionsCallback);
		require_instrumentTail.instrumentExportedHandlerTail(handler, optionsCallback);
	} catch {}
	return handler;
}
exports.withBugTrack = withBugTrack;

//# sourceMappingURL=withBugTrack.js.map