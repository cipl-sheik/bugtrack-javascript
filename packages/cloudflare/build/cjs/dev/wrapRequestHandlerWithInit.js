let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_server_utils_request_handler = require("@bugtrack/server-utils/request-handler");
const require_debug_build = require("./debug-build.js");
const require_httpServer = require("./integrations/httpServer.js");
const require_orchestrion_deferred_channels = require("./orchestrion-deferred-channels.js");
const require_flush = require("./flush.js");
const require_scope_utils = require("./scope-utils.js");
const require_cloudflareTrace = require("./utils/cloudflareTrace.js");
const require_invocationContext = require("./utils/invocationContext.js");
const require_invocationScope = require("./utils/invocationScope.js");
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
	return require_invocationScope.withInvocationIsolationScope(async (isolationScope) => {
		const { options, request, captureErrors = true } = wrapperOptions;
		const context = wrapperOptions.context;
		const invocationState = require_invocationContext.getInvocationState();
		const waitUntil = invocationState ? require_invocationContext.getInvocationWaitUntil(invocationState) : context ? require_flush.getOriginalWaitUntil(context).bind(context) : void 0;
		const client = initSdk({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		if (waitUntil) (0, _bugtrack_core_server._INTERNAL_setScopeFlushedByRuntime)(isolationScope);
		require_orchestrion_deferred_channels.flushDeferredChannelEvents();
		const tunnelResponse = !isDurableObjectContext(context) && (0, _bugtrack_core_server.handleServedTunnelRequest)(request, client);
		if (tunnelResponse) return tunnelResponse.finally(() => waitUntil?.(require_flush.flushAndDispose(client)));
		require_scope_utils.addCloudResourceContext(isolationScope);
		const attributes = {};
		if (request.cf) {
			require_scope_utils.addCultureContext(isolationScope, request.cf);
			if (typeof request.cf.httpProtocol === "string") {
				const [protocolName, protocolVersion] = request.cf.httpProtocol.toLowerCase().split("/");
				attributes[_bugtrack_conventions_attributes.NETWORK_PROTOCOL_NAME] = protocolName;
				attributes[_bugtrack_conventions_attributes.NETWORK_PROTOCOL_VERSION] = protocolVersion;
			}
		}
		if (!client) try {
			return await handler();
		} finally {
			waitUntil?.(require_flush.flushAndDispose(client));
		}
		return (0, _bugtrack_server_utils_request_handler.wrapServerRequestHandler)({
			request: stripVinextInternalData(request),
			client,
			isolationScope: (0, _bugtrack_core.getIsolationScope)(),
			options: require_httpServer.getHttpServerRequestOptions(client),
			origin: "auto.http.cloudflare",
			mechanism: captureErrors ? {
				handled: false,
				type: getRequestErrorMechanismType(context)
			} : void 0,
			attributes,
			onTraceContinued: () => require_cloudflareTrace.continueCloudflareTrace(context),
			isStreamingResponse: (response) => {
				const classification = (0, _bugtrack_core.safeCallback)(require_debug_build.DEBUG_BUILD ? "Error in `isStreamingResponse`, using the default classification:" : "", () => options.isStreamingResponse?.(response, request), () => void 0);
				return typeof classification === "boolean" ? classification : void 0;
			},
			onDone: (response) => {
				if (response?.status === 101) waitUntil?.(client.flush(2e3));
				else waitUntil?.(require_flush.flushAndDispose(client));
			}
		}, () => handler());
	}, wrapperOptions.context);
}
exports.wrapRequestHandlerWithInit = wrapRequestHandlerWithInit;

//# sourceMappingURL=wrapRequestHandlerWithInit.js.map