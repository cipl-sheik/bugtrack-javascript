interface BreadcrumbsOptions {
    dom: boolean | {
        serializeAttribute?: string | string[];
        maxStringLength?: number;
        /**
         * Called for each attribute value (including `id` and `class`) serialized into a DOM
         * breadcrumb message. Return the string to record in place of `value`, e.g. to mask
         * attributes such as `aria-label` or `title` that can contain user-visible text.
         */
        maskAttribute?: (key: string, value: string, el: HTMLElement) => string;
    };
    fetch: boolean;
    history: boolean;
    bugtrack: boolean;
    xhr: boolean;
}
/**
 * Records breadcrumbs for console calls, clicks and key presses, fetch and XHR requests, and navigations, so you can
 * see what happened before an error.
 *
 * It hooks into these browser APIs globally, so it records them for any code on the page, including third-party
 * scripts.
 */
export declare const breadcrumbsIntegration: (options?: Partial<BreadcrumbsOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Breadcrumbs";
};
export {};
//# sourceMappingURL=breadcrumbs.d.ts.map