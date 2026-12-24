/**
 * Captures JavaScript profiles in the browser, so you can see which functions are slow. Requires a browser that
 * supports the JS Self-Profiling API (Chromium-based browsers) and the `Document-Policy: js-profiling` response
 * header.
 */
export declare const browserProfilingIntegration: () => import("@bugtrack/core").Integration & {
    name: "BrowserProfiling";
};
//# sourceMappingURL=integration.d.ts.map