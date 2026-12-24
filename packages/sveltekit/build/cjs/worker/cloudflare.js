let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
let _bugtrack_core = require("@bugtrack/core");
const require_rewriteFramesIntegration = require("../server-common/integrations/rewriteFramesIntegration.js");
const require_svelteKitSpans = require("../server-common/integrations/svelteKitSpans.js");
const require_utils = require("../server-common/utils.js");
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
			...(0, _bugtrack_cloudflare.getDefaultIntegrations)(options),
			require_rewriteFramesIntegration.rewriteFramesIntegration(),
			require_svelteKitSpans.svelteKitSpansIntegration()
		],
		_extendsDefaultIntegrations: options.defaultIntegrations === void 0,
		enableOpenTelemetrySetup: true,
		...options
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "sveltekit", ["sveltekit", "cloudflare"]);
	(0, _bugtrack_cloudflare.setAsyncLocalStorageAsyncContextStrategy)();
	const handleInitBugTrack = ({ event, resolve }) => {
		const context = require_utils.getCloudflareExecutionContext(event.platform);
		if (event.platform || context) {
			(0, _bugtrack_core.addNonEnumerableProperty)(event.locals, "_bugtrackSkipRequestIsolation", true);
			return (0, _bugtrack_cloudflare._INTERNAL_wrapRequestHandler)({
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
exports.initCloudflareBugTrackHandle = initCloudflareBugTrackHandle;

//# sourceMappingURL=cloudflare.js.map