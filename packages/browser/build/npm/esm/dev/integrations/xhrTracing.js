import { isBotUserAgent } from "@bugtrack/browser-utils";
import { defineIntegration } from "@bugtrack/core";
import { instrumentXhrRequests } from "../tracing/request.js";
// src/integrations/xhrTracing.ts
const INTEGRATION_NAME = "XhrTracing";
const _xhrTracingIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (isBotUserAgent()) return;
			instrumentXhrRequests(client, {
				...options,
				tracePropagationTargets: client.getOptions().tracePropagationTargets
			});
		}
	};
});
/**
* Creates spans for outgoing XHR requests and attaches trace propagation headers to them.
*/
const xhrTracingIntegration = defineIntegration(_xhrTracingIntegration);
export { xhrTracingIntegration };

//# sourceMappingURL=xhrTracing.js.map