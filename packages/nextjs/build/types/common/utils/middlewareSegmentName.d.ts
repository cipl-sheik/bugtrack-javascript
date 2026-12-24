/** Matches the name Next.js gives a proxy run, `middleware {METHOD}`, and captures the method. */
export declare const MIDDLEWARE_SPAN_NAME_REGEX: RegExp;
export interface MiddlewareSegment {
    name: string;
    /**
     * The route of the route manifest that the request path matches, as Next.js writes routes. The proxy runs before
     * Next.js routes the request, so this is the route the request is expected to match, which goes in `url.template`.
     * `http.route` stays the route the server matched.
     */
    route?: string;
}
/**
 * Returns the segment of a proxy run: its name, `middleware {METHOD} {route}` when the request path matches a route of
 * the route manifest and `middleware {METHOD}` otherwise, and the matched route.
 *
 * The proxy runs before Next.js routes the request, so no span of the proxy carries the route. Without it, a trace that
 * starts at the proxy would be named after the proxy alone.
 *
 * Takes the attributes of the `Middleware.execute` span, or of the `Next.request` span that Next.js puts around it.
 */
export declare function getMiddlewareSegment(attributes: Record<string, unknown> | undefined): MiddlewareSegment | undefined;
/**
 * Returns the segment of a proxy run for `pathname`, including the `basePath`: its name, `middleware {METHOD} {route}`
 * when the path matches a route of the route manifest and `middleware {METHOD}` otherwise, and the matched route.
 */
export declare function getMiddlewareSegmentForPath(method: string, pathname: string | undefined): MiddlewareSegment;
//# sourceMappingURL=middlewareSegmentName.d.ts.map