/**
 * Mark an object as instrumented, storing the instrumented version.
 * @param original The original uninstrumented object
 * @param instrumented The instrumented version (defaults to original if not provided)
 */
export declare function markAsInstrumented<T>(original: T, instrumented?: T): void;
/**
 * Get the instrumented version of an object, if available.
 * Returns the instrumented version if the object was previously instrumented,
 * or undefined if not found.
 */
export declare function getInstrumented<T>(obj: T): T | undefined;
/**
 * Returns the already-instrumented version of `original` if one exists,
 * otherwise calls `instrumentFn` to create it, marks the mapping, and returns it.
 *
 * @param noMark - If true, skips storing the original→instrumented mapping.
 */
export declare function ensureInstrumented<T>(original: T, instrumentFn: (original: T) => T, noMark?: boolean): T;
/**
 * Applies `wrap` to `Class` unless `Class` is already an instrumented wrapper.
 *
 * Emitted by the Vite auto-instrumentation transform for classes the worker entry only re-exports:
 * such a class may already be hand-wrapped with `instrument*WithBugTrack` in the module it comes
 * from, which the build cannot see. Wrapping again would nest two proxies and instrument the same
 * work twice, duplicated child spans, so the hand-wrapped class is returned as-is. Not part of the
 * public API, hand-written wrapper calls are deliberately left untouched by this guard.
 */
export declare function _INTERNAL_wrapUnlessInstrumented<C>(wrap: (optionsCallback: (env: never) => unknown, Class: C) => C, optionsCallback: (env: never) => unknown, Class: C): C;
/**
 * Returns the names of the bindings whose class one of `modules` exports as an instrumented wrapper.
 *
 * Emitted by the Vite auto-instrumentation transform for classes that a module wraps in its own transform, after
 * the transform of the worker entry (the `worker.exports` file of a Void app). The entry cannot know at build time
 * which of these classes are wrapped, and only an instrumented receiver strips the trace argument of an RPC call.
 * Not part of the public API.
 */
export declare function _INTERNAL_instrumentedBindings(bindings: ReadonlyArray<readonly [bindingName: string, className: string]>, ...modules: Array<Record<string, unknown>>): string[];
//# sourceMappingURL=instrument.d.ts.map