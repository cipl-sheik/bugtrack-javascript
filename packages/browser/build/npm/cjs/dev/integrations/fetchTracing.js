let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
let _bugtrack_core = require("@bugtrack/core");
const require_request = require("../tracing/request.js");
// src/integrations/fetchTracing.ts
const INTEGRATION_NAME = "FetchTracing";
const _fetchTracingIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if ((0, _bugtrack_browser_utils.isBotUserAgent)()) return;
			require_request.instrumentFetchRequests(client, {
				...options,
				tracePropagationTargets: client.getOptions().tracePropagationTargets
			});
		}
	};
});
/**
* Creates spans for outgoing fetch requests and attaches trace propagation headers to them.
*/
const fetchTracingIntegration = (0, _bugtrack_core.defineIntegration)(_fetchTracingIntegration);
exports.fetchTracingIntegration = fetchTracingIntegration;

//# sourceMappingURL=fetchTracing.js.map