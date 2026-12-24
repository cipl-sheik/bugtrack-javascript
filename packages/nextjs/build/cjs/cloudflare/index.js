Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_opentelemetry = require("@bugtrack/opentelemetry");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_basePath = require("../common/utils/basePath.js");
const require_dropMiddlewareTunnelRequests = require("../common/utils/dropMiddlewareTunnelRequests.js");
const require_tunnelPathnameMatch = require("../common/utils/tunnelPathnameMatch.js");
const require_dropReactControlFlowErrors = require("../common/utils/dropReactControlFlowErrors.js");
const require_responseEnd = require("../common/utils/responseEnd.js");
const require_nextBugTrackPropagator = require("../server/nextBugTrackPropagator.js");
const require_prepareSafeIdGeneratorContext = require("../server/prepareSafeIdGeneratorContext.js");
const require_prerenderContext = require("../server/prerenderContext.js");
const require_serverSpanHooks = require("../server/serverSpanHooks.js");
const require_useCacheInstrumentation = require("../server/useCacheInstrumentation.js");
// src/cloudflare/index.ts
require_prepareSafeIdGeneratorContext.prepareSafeIdGeneratorContext();
var NextjsCloudflarePropagator = class extends require_nextBugTrackPropagator.NextBugTrackPropagator {
	/** @inheritDoc */
	extract(ctx, carrier, getter) {
		const activeSpan = _opentelemetry_api.trace.getSpan(_opentelemetry_api.context.active());
		const bugtrackTrace = getter.get(carrier, "bugtrack-trace");
		const incoming = (0, _bugtrack_core.extractTraceparentData)(Array.isArray(bugtrackTrace) ? bugtrackTrace[0] : bugtrackTrace);
		if (activeSpan && incoming?.parentSpanId && incoming.parentSpanId === (0, _bugtrack_core.spanToJSON)((0, _bugtrack_core.getRootSpan)(activeSpan)).parent_span_id) return ctx;
		return super.extract(ctx, carrier, getter);
	}
};
const nextjsIntegration = (0, _bugtrack_core.defineIntegration)(() => ({
	name: "Nextjs",
	setup: (client) => {
		var _client$getOptions;
		if (client.getOptions().enableOpenTelemetrySetup) {
			require_prerenderContext.markPrerendersOnTracerProvider(require_prerenderContext.getGlobalTracerProvider());
			_opentelemetry_api.propagation.setGlobalPropagator(new NextjsCloudflarePropagator());
		}
		(_client$getOptions = client.getOptions()).release ?? (_client$getOptions.release = _bugtrack_core.GLOBAL_OBJ._bugtrackRelease);
		require_serverSpanHooks.addNextjsServerSpanHooks(client);
		client.addEventProcessor(require_dropReactControlFlowErrors.dropReactControlFlowErrorsEventProcessor);
		(0, _bugtrack_opentelemetry.registerPrepareSpanScope)(client);
		client.on("beforeSampling", (samplingData) => {
			if (require_dropMiddlewareTunnelRequests.isTunnelRouteSpan(samplingData.spanAttributes, client)) samplingData.parentSampled = false;
		});
	}
}));
/**
* `withBugTrack` of `@bugtrack/cloudflare` for the Worker entry of a Next.js app, e.g. `.open-next/worker.js`. It adds the
* span handling of `@bugtrack/nextjs` and the OpenTelemetry context of Next.js. Call it at module scope of the Worker entry.
*/
const withBugTrack = (optionsCallback, handler) => {
	(0, _bugtrack_opentelemetry.setOpenTelemetryContextAsyncContextStrategy)();
	require_responseEnd.markAsyncContextOwnedByNextjsCloudflare();
	return (0, _bugtrack_cloudflare.withBugTrack)((env) => {
		const options = {
			enableOpenTelemetrySetup: true,
			...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(optionsCallback(env) || {})
		};
		(0, _bugtrack_core_server.setTunnelDefaults)({
			basePath: require_basePath.getInjectedBasePath(),
			tunnel: require_tunnelPathnameMatch.getTunnelRouteServerOptions(),
			forward: _bugtrack_core_server.forwardTunnelRequest
		});
		options.ignoreSpans = [
			...options.ignoreSpans || [],
			...require_serverSpanHooks.NEXTJS_SERVER_IGNORE_SPANS,
			{ attributes: { [require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE]: "BaseServer.handleRequest" } }
		];
		const { tracesSampler } = options;
		if (tracesSampler) options.tracesSampler = (samplingContext) => !require_dropMiddlewareTunnelRequests.isTunnelRouteSpan(samplingContext.attributes || {}) && tracesSampler(samplingContext);
		const userIntegrations = options.integrations;
		options.integrations = (defaults) => {
			const integrations = [
				...defaults,
				nextjsIntegration(),
				require_useCacheInstrumentation.nextjsUseCacheIntegration()
			];
			return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations || []];
		};
		(0, _bugtrack_core.applySdkMetadata)(options, "nextjs", ["nextjs", "cloudflare"]);
		return options;
	}, handler);
};
exports.withBugTrack = withBugTrack;
Object.prototype.hasOwnProperty.call(_bugtrack_cloudflare, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_cloudflare["__proto__"]
});
Object.keys(_bugtrack_cloudflare).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_cloudflare[k];
});

//# sourceMappingURL=index.js.map