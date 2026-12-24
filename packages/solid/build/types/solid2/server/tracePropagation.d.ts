/**
 * Continues the server's trace in the browser, so pageloads link to the request that rendered them. Works with
 * Solid's observe and dev builds; on production builds, `init` handles this itself.
 */
export declare const solidServerTracePropagationIntegration: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=tracePropagation.d.ts.map