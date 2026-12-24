import type { Context, TextMapGetter, TextMapSetter, TracerProvider } from '@opentelemetry/api';
import { BugTrackPropagator } from '@bugtrack/opentelemetry';
/**
 * A `BugTrackPropagator` that does not hand out the trace meta tags of a document while Next.js
 * prerenders it. Trace context baked into a prerendered shell would be replayed to every visitor the
 * shell is served to, so the browser could continue a trace that never handled its request. The shell
 * gets the prerender's trace in a `bugtrack-cache-origin` tag instead, which the client only links, and
 * the start of the linked span in a `bugtrack-render-start` tag.
 *
 * Both values change with every prerender, and a platform such as Vercel bills an ISR regeneration only
 * if its output changed. So the shell only gets them when the client can link the prerender, which is
 * when the prerender is sampled and the `deterministicPrerenders` build option is off. Otherwise it gets
 * an empty `bugtrack-cache-origin` tag, which still marks the pageload as served from a prerender.
 *
 * It also hands the trace of a proxy over to its render. Since 16.4.3, Next.js does that with the W3C `traceparent`
 * and `tracestate` request headers only, which `BugTrackPropagator` neither injects by default nor extracts.
 *
 * The SDK registers it when it sets up OpenTelemetry. An app that sets up OpenTelemetry itself
 * registers it in place of `BugTrackPropagator` and calls `markPrerendersOnTracerProvider` with its
 * tracer provider, which this propagator relies on to recognize a prerender and the hand-off to a render.
 */
export declare class NextBugTrackPropagator extends BugTrackPropagator {
    /** @inheritDoc */
    inject(ctx: Context, carrier: unknown, setter: TextMapSetter): void;
    /** @inheritDoc */
    extract(ctx: Context, carrier: unknown, getter: TextMapGetter): Context;
    /** Adds the trace context Next.js hands from a proxy to its render to the BugTrack trace headers. */
    private _injectTraceHandOff;
}
/**
 * Makes the tracer provider the Node SDK registered mark prerenders on the OpenTelemetry context, and
 * replaces the propagator it registered with one that hands out no meta tags on a marked context.
 */
export declare function registerNextBugTrackPropagator(provider: TracerProvider): void;
//# sourceMappingURL=nextBugTrackPropagator.d.ts.map