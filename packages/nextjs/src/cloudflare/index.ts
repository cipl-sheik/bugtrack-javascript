/* eslint-disable import/export */
import type { Context, TextMapGetter } from '@opentelemetry/api';
import { context, propagation, trace } from '@opentelemetry/api';
import type { CloudflareOptions } from '@bugtrack/cloudflare';
import { withBugTrack as withBugTrackCloudflare } from '@bugtrack/cloudflare';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  defineIntegration,
  extractTraceparentData,
  getRootSpan,
  GLOBAL_OBJ,
  spanToJSON,
} from '@bugtrack/core';
import { registerPrepareSpanScope, setOpenTelemetryContextAsyncContextStrategy } from '@bugtrack/opentelemetry';
import { forwardTunnelRequest, setTunnelDefaults } from '@bugtrack/core/server';
import { ATTR_NEXT_SPAN_TYPE } from '../common/nextSpanAttributes';
import { getInjectedBasePath } from '../common/utils/basePath';
import { isTunnelRouteSpan } from '../common/utils/dropMiddlewareTunnelRequests';
import { getTunnelRouteServerOptions } from '../common/utils/tunnelPathnameMatch';
import { dropReactControlFlowErrorsEventProcessor } from '../common/utils/dropReactControlFlowErrors';
import { markAsyncContextOwnedByNextjsCloudflare } from '../common/utils/responseEnd';
import { NextBugTrackPropagator } from '../server/nextBugTrackPropagator';
import { prepareSafeIdGeneratorContext } from '../server/prepareSafeIdGeneratorContext';
import { getGlobalTracerProvider, markPrerendersOnTracerProvider } from '../server/prerenderContext';
import { addNextjsServerSpanHooks, NEXTJS_SERVER_IGNORE_SPANS } from '../server/serverSpanHooks';
import { nextjsUseCacheIntegration } from '../server/useCacheInstrumentation';

export * from '@bugtrack/cloudflare';

// At isolate startup, so the copy of `@bugtrack/core` in the Worker bundle finds the runner on its first ID. A snapshot
// taken here is not bound to a request, unlike one taken while OpenNext loads Next.js inside the first request.
prepareSafeIdGeneratorContext();

class NextjsCloudflarePropagator extends NextBugTrackPropagator {
  /** @inheritDoc */
  public extract(ctx: Context, carrier: unknown, getter: TextMapGetter): Context {
    // Next.js extracts the request headers again from the root context when it misses its router server context, e.g.
    // on Workers where `process.cwd()` is `/bundle`. When the root span of `withBugTrack` already continued that trace,
    // this would start the Next.js request span as a second segment under the upstream span.
    const activeSpan = trace.getSpan(context.active());
    const bugtrackTrace = getter.get(carrier, 'bugtrack-trace');
    const incoming = extractTraceparentData(Array.isArray(bugtrackTrace) ? bugtrackTrace[0] : bugtrackTrace);
    if (
      activeSpan &&
      incoming?.parentSpanId &&
      incoming.parentSpanId === spanToJSON(getRootSpan(activeSpan)).parent_span_id
    ) {
      return ctx;
    }
    return super.extract(ctx, carrier, getter);
  }
}

const nextjsIntegration = defineIntegration(() => ({
  name: 'Nextjs',
  setup: client => {
    if ((client.getOptions() as CloudflareOptions).enableOpenTelemetrySetup) {
      // ISR pages revalidate inside a request of the Worker, so the prerender guard has to cover the tracer
      // provider `@bugtrack/cloudflare` registered as well.
      markPrerendersOnTracerProvider(getGlobalTracerProvider());
      propagation.setGlobalPropagator(new NextjsCloudflarePropagator());
    }
    client.getOptions().release ??= (GLOBAL_OBJ as { _bugtrackRelease?: string })._bugtrackRelease;
    addNextjsServerSpanHooks(client);
    client.addEventProcessor(dropReactControlFlowErrorsEventProcessor);
    registerPrepareSpanScope(client);
    // `dropMiddlewareTunnelRequests` only marks spans of Next.js, which are children of the root span of `withBugTrack`.
    client.on('beforeSampling', samplingData => {
      if (isTunnelRouteSpan(samplingData.spanAttributes, client)) {
        samplingData.parentSampled = false;
      }
    });
  },
}));

/**
 * `withBugTrack` of `@bugtrack/cloudflare` for the Worker entry of a Next.js app, e.g. `.open-next/worker.js`. It adds the
 * span handling of `@bugtrack/nextjs` and the OpenTelemetry context of Next.js. Call it at module scope of the Worker entry.
 */
export const withBugTrack: typeof withBugTrackCloudflare = (optionsCallback, handler) => {
  setOpenTelemetryContextAsyncContextStrategy();
  markAsyncContextOwnedByNextjsCloudflare();

  return withBugTrackCloudflare(env => {
    const options: CloudflareOptions = {
      enableOpenTelemetrySetup: true,
      ..._INTERNAL_captureOptionsSetByUser(optionsCallback(env) || {}),
    };
    // Read per request: the global is set once `instrumentation` loads, which can be after the Worker entry.
    setTunnelDefaults({
      basePath: getInjectedBasePath(),
      tunnel: getTunnelRouteServerOptions(),
      forward: forwardTunnelRequest,
    });
    options.ignoreSpans = [
      ...(options.ignoreSpans || []),
      ...NEXTJS_SERVER_IGNORE_SPANS,
      // The request spans of Next.js repeat the request span of `withBugTrack`. An ignored span does not become active,
      // so the other Next.js spans become children of the request span of `withBugTrack`, which then gets the route
      // from their `next.route` and its status from the response.
      { attributes: { [ATTR_NEXT_SPAN_TYPE]: 'BaseServer.handleRequest' } },
    ];
    const { tracesSampler } = options;
    if (tracesSampler) {
      // A `tracesSampler` can ignore the `parentSampled: false` that the Next.js integration sets for tunnel requests.
      options.tracesSampler = samplingContext =>
        !isTunnelRouteSpan(samplingContext.attributes || {}) && tracesSampler(samplingContext);
    }
    const userIntegrations = options.integrations;
    // A function, so the integrations are only created with a new client and not on every request.
    options.integrations = defaults => {
      const integrations = [...defaults, nextjsIntegration(), nextjsUseCacheIntegration()];
      return typeof userIntegrations === 'function'
        ? userIntegrations(integrations)
        : [...integrations, ...(userIntegrations || [])];
    };
    applySdkMetadata(options, 'nextjs', ['nextjs', 'cloudflare']);
    return options as ReturnType<typeof optionsCallback>;
  }, handler);
};
