import { _INTERNAL_wrapRequestHandler, getDefaultIntegrations, setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/cloudflare";
import { addNonEnumerableProperty, applySdkMetadata } from "@bugtrack/core";
import { rewriteFramesIntegration as rewriteFramesIntegration$1 } from "../server-common/integrations/rewriteFramesIntegration.js";
import { svelteKitSpansIntegration } from "../server-common/integrations/svelteKitSpans.js";
import { getCloudflareExecutionContext } from "../server-common/utils.js";
// src/worker/cloudflare.ts
/**
*  Initializes BugTrack SvelteKit Cloudflare SDK
*  This should be before the bugtrackHandle() call.
*
*  In the Node export, this is a stub that does nothing.
*/
function initCloudflareBugTrackHandle(options) {
	const opts = {
		defaultIntegrations: [
			...getDefaultIntegrations(options),
			rewriteFramesIntegration$1(),
			svelteKitSpansIntegration()
		],
		_extendsDefaultIntegrations: options.defaultIntegrations === void 0,
		enableOpenTelemetrySetup: true,
		...options
	};
	applySdkMetadata(opts, "sveltekit", ["sveltekit", "cloudflare"]);
	setAsyncLocalStorageAsyncContextStrategy();
	const handleInitBugTrack = ({ event, resolve }) => {
		const context = getCloudflareExecutionContext(event.platform);
		if (event.platform || context) {
			addNonEnumerableProperty(event.locals, "_bugtrackSkipRequestIsolation", true);
			return _INTERNAL_wrapRequestHandler({
				options: opts,
				request: event.request,
				context,
				captureErrors: false
			}, () => resolve(event));
		}
		return resolve(event);
	};
	return handleInitBugTrack;
}
export { initCloudflareBugTrackHandle };

//# sourceMappingURL=cloudflare.js.map