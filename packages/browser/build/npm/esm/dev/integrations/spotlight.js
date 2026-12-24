import { debug, defineIntegration, serializeEnvelope } from "@bugtrack/core";
import { getNativeImplementation } from "@bugtrack/browser-utils";
import { BROWSER_WEB_VITAL_INP_TARGET } from "@bugtrack/conventions/attributes";
import { UI_INTERACTION_CLICK } from "@bugtrack/conventions/op";
import { DEBUG_BUILD } from "../debug-build.js";
// src/integrations/spotlight.ts
const INTEGRATION_NAME = "SpotlightBrowser";
const SPOTLIGHT_IGNORE_SPANS = [{
	op: UI_INTERACTION_CLICK,
	name: "#bugtrack-spotlight"
}, {
	op: UI_INTERACTION_CLICK,
	attributes: { [BROWSER_WEB_VITAL_INP_TARGET]: "#bugtrack-spotlight" }
}];
const _spotlightIntegration = ((options = {}) => {
	const sidecarUrl = options.sidecarUrl || "http://localhost:8969/stream";
	return {
		name: INTEGRATION_NAME,
		setup: () => {
			DEBUG_BUILD && debug.log("Using Sidecar URL", sidecarUrl);
		},
		beforeSetup(client) {
			const opts = client.getOptions();
			opts.ignoreSpans = [...opts.ignoreSpans || [], ...SPOTLIGHT_IGNORE_SPANS];
		},
		afterAllSetup: (client) => {
			setupSidecarForwarding(client, sidecarUrl);
		}
	};
});
function setupSidecarForwarding(client, sidecarUrl) {
	const makeFetch = getNativeImplementation("fetch");
	let failCount = 0;
	client.on("beforeEnvelope", (envelope) => {
		if (failCount > 3) {
			DEBUG_BUILD && debug.warn("[Spotlight] Disabled BugTrack -> Spotlight integration due to too many failed requests:", failCount);
			return;
		}
		makeFetch(sidecarUrl, {
			method: "POST",
			body: serializeEnvelope(envelope),
			headers: { "Content-Type": "application/x-bugtrack-envelope" },
			mode: "cors"
		}).then((res) => {
			if (res.status >= 200 && res.status < 400) failCount = 0;
		}, (err) => {
			failCount++;
			DEBUG_BUILD && debug.error("BugTrack SDK can't connect to Sidecar is it running? See: https://spotlightjs.com/sidecar/npx/", err);
		});
	});
}
/**
* Use this integration to send errors and transactions to Spotlight.
*
* Learn more about spotlight at https://spotlightjs.com
*/
const spotlightBrowserIntegration = defineIntegration(_spotlightIntegration);
export { INTEGRATION_NAME, SPOTLIGHT_IGNORE_SPANS, spotlightBrowserIntegration };

//# sourceMappingURL=spotlight.js.map