/**
 * Matches a URL pathname against a list of TanStack Start route patterns (the `fullPaths` of the generated route tree).
 * Supports `$param`, `prefix{$param}suffix`, optional `{-$param}` and splat (`$`, `{$}`) segments, as well as
 * index routes (trailing slash). If several patterns match, the most specific one is picked the way TanStack Router
 * picks it.
 */
export declare function matchUrlToRoutePattern(pathname: string, patterns: string[]): string | undefined;
/**
 * Updates the active root span with a parametrized route name.
 */
export declare function updateSpanWithRouteParametrization(method: string, pathname: string, patterns: string[]): void;
//# sourceMappingURL=routeParametrization.d.ts.map