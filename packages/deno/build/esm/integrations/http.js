import { subscribe } from "node:diagnostics_channel";
import { errorMonitor } from "node:events";
import { defineIntegration } from "@bugtrack/core";
import { DEFAULT_IGNORE_STATUS_CODES, HTTP_ON_CLIENT_REQUEST, HTTP_ON_SERVER_REQUEST, getHttpClientSubscriptions, getHttpServerSubscriptions, getRequestOptions, processHttpServerTransactionEvent } from "@bugtrack/core/server";
// src/integrations/http.ts
const INTEGRATION_NAME = "DenoHttp";
const _denoHttpIntegration = ((options = {}) => {
	const breadcrumbs = options.breadcrumbs ?? true;
	const tracePropagation = options.tracePropagation ?? true;
	const ignoreStatusCodes = options.ignoreStatusCodes ?? DEFAULT_IGNORE_STATUS_CODES;
	return {
		name: INTEGRATION_NAME,
		processEvent(event) {
			return processHttpServerTransactionEvent(event, ignoreStatusCodes, "auto.http.http_server");
		},
		setupOnce() {
			const { [HTTP_ON_SERVER_REQUEST]: onHttpServerRequest } = getHttpServerSubscriptions({
				...options,
				errorMonitor
			});
			subscribe(HTTP_ON_SERVER_REQUEST, onHttpServerRequest);
			const { ignoreOutgoingRequests } = options;
			const { [HTTP_ON_CLIENT_REQUEST]: onHttpClientRequest } = getHttpClientSubscriptions({
				...options,
				breadcrumbs,
				tracePropagation,
				applyCustomAttributesOnSpan: options.outgoingRequestApplyCustomAttributes,
				ignoreOutgoingRequests: ignoreOutgoingRequests ? (url, request) => ignoreOutgoingRequests(url, getRequestOptions(request)) : void 0,
				suppressOtelWarning: true,
				errorMonitor
			});
			subscribe(HTTP_ON_CLIENT_REQUEST, onHttpClientRequest);
		}
	};
});
/**
* Traces incoming and outgoing HTTP requests made with `node:http`, and propagates traces between them.
*
* For `Deno.serve(...)`, see {@link denoServeIntegration}.
*/
const denoHttpIntegration = defineIntegration(_denoHttpIntegration);
export { denoHttpIntegration };

//# sourceMappingURL=http.js.map