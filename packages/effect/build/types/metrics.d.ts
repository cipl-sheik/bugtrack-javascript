import * as Layer from 'effect/Layer';
/**
 * Effect Layer that periodically flushes metrics to BugTrack.
 * The layer manages its own state for delta counter calculations,
 * which is automatically cleaned up when the layer is finalized.
 */
export declare const layerMetrics: Layer.Layer<never, never, never>;
//# sourceMappingURL=metrics.d.ts.map