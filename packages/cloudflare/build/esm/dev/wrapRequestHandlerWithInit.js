import { NETWORK_PROTOCOL_NAME, NETWORK_PROTOCOL_VERSION } from "@bugtrack/conventions/attributes";
import { getIsolationScope, safeCallback } from "@bugtrack/core";
import { _INTERNAL_setScopeFlushedByRuntime, handleServedTunnelRequest } from "@bugtrack/core/server";
import { wrapServerRequestHandler } from "@bugtrack/server-utils/request-handler";
import { DEBUG_BUILD } from "./debug-build.js";
import { getHttpServerRequestOptions } from "./integrations/httpServer.js";
import { flushDeferredChannelEvents } from "./orchestrion-deferred-channels.js";
import { flushAndDispose, getOriginalWaitUntil } from "./flush.js";
import { addCloudResourceContext, addCultureContext } from "./scope-utils.js";
import { continueCloudflareTrace } from "./utils/cloudflareTrace.js";
import { getInvocationState, getInvocationWaitUntil } from "./utils/invocationContext.js";
import { withInvocationIsolationScope } from "./utils/invocationScope.js";
// src/wrapRequestHandlerWithInit.ts
function isDurableObjectContext(context) {
	return !!context && "storage" in context;
}
function getRequestErrorMechanismType(context) {
	return isDurableObjectContext(context) ? "auto.faas.cloudflare.durable_object" : "auto.http.cloudflare";
}
/**
* vinext's Workers Cache adapter issues its response-stage request with internal data:
* `__vinext_*` query parameters and `x-vinext-internal-*` headers, which can carry unfiltered
* query values. The SDK must not record them. Returns the original request when it carries no
* vinext data, so non-vinext traffic is untouched.
*/
function stripVinextInternalData(request) {
	if (!request.url.includes("__vinext_cache_key=")) return request;
	try {
		const url = new URL(request.url);
		url.searchParams.delete("__vinext_cache_key");
		const headers = new Headers(request.headers);
		for (const name of [...headers.keys()]) if (name.startsWith("x-vinext-internal-")) headers.delete(name);
		return new Request(url.toString(), {
			method: request.method,
			headers,
			cf: request.cf
		});
	} catch {
		return request;
	}
}
/**
* Same as {@link wrapRequestHandler}, but with the SDK initialization injected.
*
* Wrappers that are only reachable from the main entry point — where `nodejs_compat` is a
* requirement anyway — pass `init` from `sdk.ts` so `enableOpenTelemetrySetup` is honored.
*
* @internal
*/
function wrapRequestHandlerWithInit(wrapperOptions, handler, initSdk) {
	return withInvocationIsolationScope(async (isolationScope) => {
		const { options, request, captureErrors = true } = wrapperOptions;
		const context = wrapperOptions.context;
		const invocationState = getInvocationState();
		const waitUntil = invocationState ? getInvocationWaitUntil(invocationState) : context ? getOriginalWaitUntil(context).bind(context) : void 0;
		const client = initSdk({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		if (waitUntil) _INTERNAL_setScopeFlushedByRuntime(isolationScope);
		flushDeferredChannelEvents();
		const tunnelResponse = !isDurableObjectContext(context) && handleServedTunnelRequest(request, client);
		if (tunnelResponse) return tunnelResponse.finally(() => waitUntil?.(flushAndDispose(client)));
		addCloudResourceContext(isolationScope);
		const attributes = {};
		if (request.cf) {
			addCultureContext(isolationScope, request.cf);
			if (typeof request.cf.httpProtocol === "string") {
				const [protocolName, protocolVersion] = request.cf.httpProtocol.toLowerCase().split("/");
				attributes[NETWORK_PROTOCOL_NAME] = protocolName;
				attributes[NETWORK_PROTOCOL_VERSION] = protocolVersion;
			}
		}
		if (!client) try {
			return await handler();
		} finally {
			waitUntil?.(flushAndDispose(client));
		}
		return wrapServerRequestHandler({
			request: stripVinextInternalData(request),
			client,
			isolationScope: getIsolationScope(),
			options: getHttpServerRequestOptions(client),
			origin: "auto.http.cloudflare",
			mechanism: captureErrors ? {
				handled: false,
				type: getRequestErrorMechanismType(context)
			} : void 0,
			attributes,
			onTraceContinued: () => continueCloudflareTrace(context),
			isStreamingResponse: (response) => {
				const classification = safeCallback(DEBUG_BUILD ? "Error in `isStreamingResponse`, using the default classification:" : "", () => options.isStreamingResponse?.(response, request), () => void 0);
				return typeof classification === "boolean" ? classification : void 0;
			},
			onDone: (response) => {
				if (response?.status === 101) waitUntil?.(client.flush(2e3));
				else waitUntil?.(flushAndDispose(client));
			}
		}, () => handler());
	}, wrapperOptions.context);
}
export { wrapRequestHandlerWithInit };

//# sourceMappingURL=wrapRequestHandlerWithInit.js.map