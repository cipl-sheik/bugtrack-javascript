import type { Span, StartSpanOptions } from '@bugtrack/core';
import type * as EffectLayer from 'effect/Layer';
import * as EffectTracer from 'effect/Tracer';
/**
 * The client and the server entry hand different `startInactiveSpan` functions to
 * {@link makeBugTrackTracer}: the browser one from `@bugtrack/core/browser`, which installs the span
 * streaming integration on first use, and the plain one from `@bugtrack/core`, which does not.
 */
export type StartInactiveSpan = (options: StartSpanOptions) => Span;
/**
 * Makes the tracer continue the trace of a `Tracer.externalSpan` parent instead of ignoring it. Provide it
 * next to `layerTracer` to continue every external span in the runtime, or provide it to a single
 * effect with `Effect.provide` to continue only that one.
 */
export declare const layerExternalSpan: EffectLayer.Layer<never>;
/**
 * Makes Effect record its spans with `tracer`. Effect v3 reads the tracer from its default services, which a
 * `Tracer.Tracer` service does not change, so v3 needs `Layer.setTracer`.
 */
export declare function makeTracerLayer(tracer: EffectTracer.Tracer): EffectLayer.Layer<never>;
/**
 * Creates an Effect `Tracer` that records Effect spans as BugTrack spans.
 *
 * Use the `Tracer` exported from `@bugtrack/effect` rather than calling this directly — the
 * client and server entries each bind the right `startInactiveSpan` for their platform.
 *
 * `newTraceForRootSpans` is the one behavioural difference between the platforms: Effect gives every
 * parentless span a fresh trace id, and on a long-lived server nothing else forks the propagation
 * context, so the server tracer follows Effect and starts a new trace. In the browser the page trace is
 * the intended home of every span, so the client tracer keeps parentless spans in it.
 */
export declare function makeBugTrackTracer(startInactiveSpan: StartInactiveSpan, newTraceForRootSpans: boolean): EffectTracer.Tracer;
//# sourceMappingURL=tracer.d.ts.map