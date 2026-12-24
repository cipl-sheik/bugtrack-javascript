/**
 * Effect `Tracer` that records Effect spans as BugTrack spans on the server.
 *
 * Deliberately the plain `@bugtrack/core` variant, not `@bugtrack/core/browser`: the browser one guards
 * every span start with a `getClient()` lookup to lazily install `spanStreamingIntegration`, which on
 * the server is pure overhead — `ServerRuntimeClient` already installs it eagerly.
 *
 * Every parentless Effect span starts a new trace. A server process forks no propagation context on
 * its own, so without this every request, reactor and background job of the process would land in
 * one trace.
 *
 * See `./client/tracer.ts` for why the call is wrapped in an arrow.
 */
export declare const Tracer: import("effect/Tracer").Tracer;
/**
 * Layer that records Effect spans as BugTrack spans in the server.
 */
export declare const layerTracer: import("effect/Layer").Layer<never, never, never>;
//# sourceMappingURL=tracer.d.ts.map