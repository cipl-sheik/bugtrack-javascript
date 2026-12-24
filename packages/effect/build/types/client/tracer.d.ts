/**
 * Effect `Tracer` that records Effect spans as BugTrack spans in browser clients.
 *
 * Wrapped in an arrow rather than passed by reference so the import binding is read per span. That
 * keeps the browser variant substitutable (mocks, bundler interop) exactly as it was when the tracer
 * called it directly.
 */
export declare const Tracer: import("effect/Tracer").Tracer;
/**
 * Layer that records Effect spans as BugTrack spans in browser clients.
 */
export declare const layerTracer: import("effect/Layer").Layer<never, never, never>;
//# sourceMappingURL=tracer.d.ts.map