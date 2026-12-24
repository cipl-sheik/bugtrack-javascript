import * as Layer from 'effect/Layer';
/**
 * Registers a BugTrack `ErrorReporter` for `Effect.withErrorReporting`, `ErrorReporter.report` and the
 * built-in HTTP and RPC reporting boundaries. Existing reporters are kept.
 *
 * Effect v3 has no `ErrorReporter` API, so the returned layer is empty there.
 */
export declare function makeBugTrackErrorReporterLayer(): Layer.Layer<never>;
//# sourceMappingURL=errorReporter.d.ts.map