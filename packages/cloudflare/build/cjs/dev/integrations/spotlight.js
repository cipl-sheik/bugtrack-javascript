let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
// src/integrations/spotlight.ts
const INTEGRATION_NAME = "Spotlight";
const _spotlightIntegration = ((options = {}) => {
	const sidecarUrl = options.sidecarUrl || "http://localhost:8969/stream";
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[Spotlight] Using Sidecar URL", sidecarUrl);
			setupSidecarForwarding(client, sidecarUrl);
		}
	};
});
/**
* Use this integration to send errors and transactions to Spotlight.
*
* Learn more about spotlight at https://spotlightjs.com
*
* Important: This integration is intended for local development only.
* Each forwarded envelope counts as a Worker subrequest (50 free / 1000 paid
* per invocation), so it should not be enabled in production.
*/
const spotlightIntegration = (0, _bugtrack_core.defineIntegration)(_spotlightIntegration);
function setupSidecarForwarding(client, sidecarUrl) {
	const parsedUrl = parseSidecarUrl(sidecarUrl);
	if (!parsedUrl) return;
	let failCount = 0;
	client.on("beforeEnvelope", (envelope) => {
		if (failCount > 3) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[Spotlight] Disabled BugTrack -> Spotlight forwarding due to too many failed requests");
			return;
		}
		const body = (0, _bugtrack_core.serializeEnvelope)(envelope);
		(0, _bugtrack_core.suppressTracing)(() => {
			fetch(parsedUrl.href, {
				method: "POST",
				body,
				headers: { "Content-Type": "application/x-bugtrack-envelope" }
			}).then((res) => {
				res.text().catch(() => {});
				if (res.status >= 200 && res.status < 400) failCount = 0;
			}, () => {
				failCount++;
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[Spotlight] Failed to send envelope to Spotlight Sidecar");
			});
		});
	});
}
function parseSidecarUrl(url) {
	try {
		return new URL(url);
	} catch {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Spotlight] Invalid sidecar URL: ${url}`);
		return;
	}
}
exports.INTEGRATION_NAME = INTEGRATION_NAME;
exports.spotlightIntegration = spotlightIntegration;

//# sourceMappingURL=spotlight.js.map