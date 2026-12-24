let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
let _bugtrack_core = require("@bugtrack/core");
const require_request = require("../tracing/request.js");
// src/integrations/xhrTracing.ts
const INTEGRATION_NAME = "XhrTracing";
const _xhrTracingIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if ((0, _bugtrack_browser_utils.isBotUserAgent)()) return;
			require_request.instrumentXhrRequests(client, {
				...options,
				tracePropagationTargets: client.getOptions().tracePropagationTargets
			});
		}
	};
});
/**
* Creates spans for outgoing XHR requests and attaches trace propagation headers to them.
*/
const xhrTracingIntegration = (0, _bugtrack_core.defineIntegration)(_xhrTracingIntegration);
exports.xhrTracingIntegration = xhrTracingIntegration;

//# sourceMappingURL=xhrTracing.js.map