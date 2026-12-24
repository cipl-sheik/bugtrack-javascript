import type { Context } from '@opentelemetry/api';
/**
 * Merge BugTrack scopes into an OpenTelemetry {@link Context} and apply trace-context adjustments
 * used by BugTrack OpenTelemetry context manager(s).
 *
 * @param context - Context passed into `ContextManager.with`.
 * @param activeContext - Context that was active before entering `with` (e.g. `this.active()`), used
 *   to restore the parent span when the incoming span is marked ignored for children.
 * @returns A new context ready for `super.with` / `AsyncLocalStorage.run`.
 */
export declare function buildContextWithBugTrackScopes(context: Context): Context;
//# sourceMappingURL=buildContextWithBugTrackScopes.d.ts.map