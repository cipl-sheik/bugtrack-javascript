import type { Plugin } from 'vite';
/**
 * Extracts route patterns from TanStack Start's generated routeTree.gen.ts
 * and replaces `__BUGTRACK_ROUTE_PATTERNS__` references with the extracted patterns.
 *
 * The route tree file is read during `transform` rather than `config` because
 * TanStack Start generates it during the build.
 */
export declare function makeRoutePatternPlugin(): Plugin;
/**
 * Finds the generated route tree. TanStack Start writes it to `<srcDirectory>/routeTree.gen.ts`, and the
 * `srcDirectory` option (default `src`) is not exposed by its Vite plugin, so we check `src` first and then
 * every other top-level directory.
 */
export declare function findRouteTreeFile(root: string): string | undefined;
/**
 * Extracts full route path patterns from the content of routeTree.gen.ts.
 *
 * Parses the `fullPaths` type union which contains the resolved full paths
 * (e.g., `fullPaths: '/' | '/page-a' | '/users/$userId'`).
 * This is more reliable than `path:` properties which can be relative for nested routes.
 */
export declare function extractRoutePatterns(content: string): string[];
//# sourceMappingURL=routePatterns.d.ts.map