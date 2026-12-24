declare const definedPiniaIntegration: (pinia: unknown, options?: Partial<{
    attachPiniaState: boolean;
    addBreadcrumbs: boolean;
    actionTransformer: (action: string) => any;
    stateTransformer: (state: Record<string, unknown>) => any;
}> | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
/**
 * Adds Pinia store state to events and records store actions as breadcrumbs.
 *
 * This only works if "@pinia/nuxt" is added to the `modules` array.
 */
export declare const piniaIntegration: typeof definedPiniaIntegration;
export {};
//# sourceMappingURL=piniaIntegration.d.ts.map