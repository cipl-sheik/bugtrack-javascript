/**
 * Adds tracing for queries made with Neon (`@neondatabase/serverless` >=1 <2), over both the WebSocket and the HTTP
 * driver. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const neonIntegration: () => import("@bugtrack/core").Integration & {
    name: "Neon";
};
//# sourceMappingURL=neon.d.ts.map