/**
 * Gives a span to a middleware that Hono does not see, because the framework calls it from the route handler
 * (the directory middleware of Void). A BugTrack bundler plugin adds the call to the module of the framework.
 *
 * @internal Only meant for BugTrack-internal SDK usage.
 * @hidden
 */
export declare function wrapMiddlewareWithNamedSpan<T>(handler: T, spanName: string): T;
//# sourceMappingURL=wrapDirectoryMiddleware.d.ts.map