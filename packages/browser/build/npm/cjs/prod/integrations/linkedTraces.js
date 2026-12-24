let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
let _bugtrack_core = require("@bugtrack/core");
const require_linkedTraces = require("../tracing/linkedTraces.js");
// src/integrations/linkedTraces.ts
const _linkedTracesIntegration = ((options = {}) => {
	const { storage = "in-memory", consistentTraceSampling = false } = options;
	return {
		name: "LinkedTraces",
		setup(client) {
			if ((0, _bugtrack_browser_utils.isBotUserAgent)()) return;
			require_linkedTraces.linkTraces(client, {
				linkPreviousTrace: storage,
				consistentTraceSampling
			});
		}
	};
});
/**
* Links each new trace to the previous one, so you can navigate between traces in BugTrack.
*/
const linkedTracesIntegration = (0, _bugtrack_core.defineIntegration)(_linkedTracesIntegration);
exports.linkedTracesIntegration = linkedTracesIntegration;

//# sourceMappingURL=linkedTraces.js.map