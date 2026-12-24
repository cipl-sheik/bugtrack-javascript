/**
 * Subset of ServerBuild shape for middleware name lookup and prerender detection.
 * The official React Router types don't expose `middleware` on route modules yet.
 * @internal
 */
interface ServerBuildLike {
    routes?: Record<string, {
        module?: {
            middleware?: Array<{
                name?: string;
            }>;
        };
    }>;
    /** The paths React Router prerenders to static HTML at build time. */
    prerender?: string[];
}
/** @internal */
export declare const GLOBAL_KEY = "__bugtrackSetServerBuild";
/** @internal */
export declare function isServerBuildLike(build: unknown): build is ServerBuildLike;
/** @internal */
export declare function setServerBuild(build: ServerBuildLike): void;
/** @internal */
export declare function getMiddlewareName(routeId: string, index: number): string | undefined;
/**
 * Whether the current request renders a path from the build's `prerender` list.
 *
 * In production these paths are served as static files and never reach the request handler, so a
 * render of one is the build-time prerender. Trace meta tags must not be written into that HTML:
 * every visitor of the static page would continue the same trace.
 *
 * @internal
 */
export declare function isPrerenderRequest(): boolean;
/** @internal */
export declare function registerServerBuildGlobal(): void;
/** @internal Exported for testing. */
export declare function _resetServerBuild(): void;
export {};
//# sourceMappingURL=serverBuild.d.ts.map