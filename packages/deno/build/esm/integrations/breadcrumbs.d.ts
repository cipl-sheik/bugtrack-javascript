interface BreadcrumbsOptions {
    bugtrack: boolean;
    /**
     * @deprecated Fetch breadcrumbs are recorded by `fetchIntegration`. Disable them with
     * `fetchIntegration({ breadcrumbs: false })` instead. This option no longer has any effect and
     * will be removed in a future major version.
     */
    fetch: boolean;
}
/**
 * Records a breadcrumb for each event that BugTrack sends. Console breadcrumbs come from `consoleIntegration`.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.breadcrumbsIntegration(),
 *   ],
 * })
 * ```
 */
export declare const breadcrumbsIntegration: (options?: Partial<BreadcrumbsOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Breadcrumbs";
};
export {};
