import type { BrowserOptions } from '@bugtrack/browser';
import type * as EffectLayer from 'effect/Layer';
export { init } from './sdk';
/**
 * Options for the BugTrack Effect client layer.
 */
export type EffectClientLayerOptions = BrowserOptions;
/**
 * Creates an Effect Layer that initializes BugTrack for browser clients.
 *
 * On Effect v4 the layer also registers a BugTrack `ErrorReporter`, so failures passing through
 * `Effect.withErrorReporting`, `ErrorReporter.report` or the built-in HTTP and RPC boundaries are captured.
 *
 * To enable Effect tracing, logs, or metrics, merge the respective layers:
 * - `BugTrack.layerTracer` for tracing
 * - `BugTrack.layerLogger` for logs
 * - `BugTrack.layerMetrics` for metrics
 *
 * @example
 * ```typescript
 * import * as BugTrack from '@bugtrack/effect/client';
 * import { Layer } from 'effect';
 *
 * const BugTrackLayer = Layer.mergeAll(
 *   BugTrack.layer({
 *     dsn: '__DSN__',
 *     integrations: [BugTrack.browserTracingIntegration()],
 *     tracesSampleRate: 1.0,
 *   }),
 *   BugTrack.layerTracer,
 *   BugTrack.layerLogger,
 * );
 * ```
 */
export declare function layer(options: EffectClientLayerOptions): EffectLayer.Layer<never, never, never>;
//# sourceMappingURL=index.d.ts.map