/**
 * Shim for the edge build so named imports from `@bugtrack/nextjs` stay resolvable in
 * edge-compiled instrumentation modules. The real implementation ships in the server build;
 * Vercel AI is not instrumented on the edge runtime.
 */
export declare const vercelAIIntegration: () => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=vercelAIIntegrationShim.d.ts.map