/**
 * The app's `basePath`, which `withBugTrackConfig` injects. The client bundle reads it from `env`. On the server,
 * `@bugtrack/nextjs` is external, so `env` isn't inlined there and it reads the injected global instead.
 */
export declare function getInjectedBasePath(): string | undefined;
//# sourceMappingURL=basePath.d.ts.map