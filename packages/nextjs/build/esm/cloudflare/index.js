import { context, propagation, trace } from "@opentelemetry/api";
import { withBugTrack as withBugTrack$1 } from "@bugtrack/cloudflare";
import { GLOBAL_OBJ, _INTERNAL_captureOptionsSetByUser, applySdkMetadata, defineIntegration, extractTraceparentData, getRootSpan, spanToJSON } from "@bugtrack/core";
import { registerPrepareSpanScope, setOpenTelemetryContextAsyncContextStrategy } from "@bugtrack/opentelemetry";
import { forwardTunnelRequest, setTunnelDefaults } from "@bugtrack/core/server";
import { ATTR_NEXT_SPAN_TYPE } from "../common/nextSpanAttributes.js";
import { getInjectedBasePath } from "../common/utils/basePath.js";
import { isTunnelRouteSpan } from "../common/utils/dropMiddlewareTunnelRequests.js";
import { getTunnelRouteServerOptions } from "../common/utils/tunnelPathnameMatch.js";
import { dropReactControlFlowErrorsEventProcessor } from "../common/utils/dropReactControlFlowErrors.js";
import { markAsyncContextOwnedByNextjsCloudflare } from "../common/utils/responseEnd.js";
import { NextBugTrackPropagator } from "../server/nextBugTrackPropagator.js";
import { prepareSafeIdGeneratorContext } from "../server/prepareSafeIdGeneratorContext.js";
import { getGlobalTracerProvider, markPrerendersOnTracerProvider } from "../server/prerenderContext.js";
import { NEXTJS_SERVER_IGNORE_SPANS, addNextjsServerSpanHooks } from "../server/serverSpanHooks.js";
import { nextjsUseCacheIntegration } from "../server/useCacheInstrumentation.js";
export * from "@bugtrack/cloudflare";
// src/cloudflare/index.ts
prepareSafeIdGeneratorContext();
var NextjsCloudflarePropagator = class extends NextBugTrackPropagator {
	/** @inheritDoc */
	extract(ctx, carrier, getter) {
		const activeSpan = trace.getSpan(context.active());
		const bugtrackTrace = getter.get(carrier, "bugtrack-trace");
		const incoming = extractTraceparentData(Array.isArray(bugtrackTrace) ? bugtrackTrace[0] : bugtrackTrace);
		if (activeSpan && incoming?.parentSpanId && incoming.parentSpanId === spanToJSON(getRootSpan(activeSpan)).parent_span_id) return ctx;
		return super.extract(ctx, carrier, getter);
	}
};
const nextjsIntegration = defineIntegration(() => ({
	name: "Nextjs",
	setup: (client) => {
		var _client$getOptions;
		if (client.getOptions().enableOpenTelemetrySetup) {
			markPrerendersOnTracerProvider(getGlobalTracerProvider());
			propagation.setGlobalPropagator(new NextjsCloudflarePropagator());
		}
		(_client$getOptions = client.getOptions()).release ?? (_client$getOptions.release = GLOBAL_OBJ._bugtrackRelease);
		addNextjsServerSpanHooks(client);
		client.addEventProcessor(dropReactControlFlowErrorsEventProcessor);
		registerPrepareSpanScope(client);
		client.on("beforeSampling", (samplingData) => {
			if (isTunnelRouteSpan(samplingData.spanAttributes, client)) samplingData.parentSampled = false;
		});
	}
}));
/**
* `withBugTrack` of `@bugtrack/cloudflare` for the Worker entry of a Next.js app, e.g. `.open-next/worker.js`. It adds the
* span handling of `@bugtrack/nextjs` and the OpenTelemetry context of Next.js. Call it at module scope of the Worker entry.
*/
const withBugTrack = (optionsCallback, handler) => {
	setOpenTelemetryContextAsyncContextStrategy();
	markAsyncContextOwnedByNextjsCloudflare();
	return withBugTrack$1((env) => {
		const options = {
			enableOpenTelemetrySetup: true,
			..._INTERNAL_captureOptionsSetByUser(optionsCallback(env) || {})
		};
		setTunnelDefaults({
			basePath: getInjectedBasePath(),
			tunnel: getTunnelRouteServerOptions(),
			forward: forwardTunnelRequest
		});
		options.ignoreSpans = [
			...options.ignoreSpans || [],
			...NEXTJS_SERVER_IGNORE_SPANS,
			{ attributes: { [ATTR_NEXT_SPAN_TYPE]: "BaseServer.handleRequest" } }
		];
		const { tracesSampler } = options;
		if (tracesSampler) options.tracesSampler = (samplingContext) => !isTunnelRouteSpan(samplingContext.attributes || {}) && tracesSampler(samplingContext);
		const userIntegrations = options.integrations;
		options.integrations = (defaults) => {
			const integrations = [
				...defaults,
				nextjsIntegration(),
				nextjsUseCacheIntegration()
			];
			return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations || []];
		};
		applySdkMetadata(options, "nextjs", ["nextjs", "cloudflare"]);
		return options;
	}, handler);
};
export { withBugTrack };

//# sourceMappingURL=index.js.map