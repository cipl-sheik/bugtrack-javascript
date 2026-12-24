/** Installs the `use cache` handler instrumentation once per process.
 *
 *  Only exported for testing.
 *
 *  @internal
 */
export declare function _instrumentUseCacheHandlers(): void;
/**
 * Traces reads and writes of Next.js `use cache` functions, including whether a read was a cache hit or miss.
 */
export declare const nextjsUseCacheIntegration: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=useCacheInstrumentation.d.ts.map