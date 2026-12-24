import type * as Layer from 'effect/Layer';
/**
 * Layer that sends Effect logs to BugTrack. It adds the BugTrack logger to the loggers in place, so Effect still logs
 * to the console.
 *
 * Effect v4 builds all layers of a `Layer.mergeAll` from the same loggers, so next to another layer that adds a
 * logger, only one of the two loggers stays. Stack such layers with `Layer.provideMerge`:
 *
 * @example
 * ```typescript
 * const LoggerLayer = BugTrack.layerLogger.pipe(Layer.provideMerge(OtlpLoggerLayer));
 * ```
 */
export declare const layerLogger: Layer.Layer<never>;
//# sourceMappingURL=logger.d.ts.map