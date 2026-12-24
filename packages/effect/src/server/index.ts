import type { NodeOptions } from '@bugtrack/node';
import type * as EffectLayer from 'effect/Layer';
import { empty as emptyLayer, merge as mergeLayer, suspend as suspendLayer } from 'effect/Layer';
import { makeBugTrackErrorReporterLayer } from '../errorReporter';
import { init } from './sdk';

export { init } from './sdk';

/**
 * Options for the BugTrack Effect server layer.
 */
export type EffectServerLayerOptions = NodeOptions;

/**
 * Creates an Effect Layer that initializes BugTrack for Node.js servers.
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
 * import * as BugTrack from '@bugtrack/effect/server';
 * import { NodeRuntime } from '@effect/platform-node';
 * import { Layer } from 'effect';
 * import { HttpLayer } from './Http.js';
 *
 * const BugTrackLayer = Layer.mergeAll(
 *   BugTrack.layer({ dsn: '__DSN__', tracesSampleRate: 1.0 }),
 *   BugTrack.layerTracer,
 *   BugTrack.layerLogger,
 *   BugTrack.layerMetrics,
 * );
 *
 * const MainLayer = HttpLayer.pipe(Layer.provide(BugTrackLayer));
 * MainLayer.pipe(Layer.launch, NodeRuntime.runMain);
 * ```
 */
export function layer(options: EffectServerLayerOptions): EffectLayer.Layer<never, never, never> {
  return mergeLayer(
    suspendLayer(() => {
      init(options);
      return emptyLayer;
    }),
    makeBugTrackErrorReporterLayer(),
  );
}
