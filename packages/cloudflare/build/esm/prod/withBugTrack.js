import { setAsyncLocalStorageAsyncContextStrategyForWorker } from "./utils/asyncContextStrategy.js";
import { instrumentExportedHandlerEmail } from "./instrumentations/worker/instrumentEmail.js";
import { instrumentExportedHandlerFetch } from "./instrumentations/worker/instrumentFetch.js";
import { instrumentExportedHandlerQueue } from "./instrumentations/worker/instrumentQueue.js";
import { instrumentExportedHandlerScheduled } from "./instrumentations/worker/instrumentScheduled.js";
import { instrumentExportedHandlerTail } from "./instrumentations/worker/instrumentTail.js";
import { isCloudflareClass } from "./utils/isCloudflareClass.js";
import { instrumentWorkerEntrypoint } from "./instrumentations/instrumentWorkerEntrypoint.js";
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
	if (isCloudflareClass(handler, "WorkerEntrypoint")) return instrumentWorkerEntrypoint(optionsCallback, handler);
	setAsyncLocalStorageAsyncContextStrategyForWorker();
	try {
		instrumentExportedHandlerFetch(handler, optionsCallback);
		instrumentExportedHandlerScheduled(handler, optionsCallback);
		instrumentExportedHandlerEmail(handler, optionsCallback);
		instrumentExportedHandlerQueue(handler, optionsCallback);
		instrumentExportedHandlerTail(handler, optionsCallback);
	} catch {}
	return handler;
}
export { withBugTrack };

//# sourceMappingURL=withBugTrack.js.map