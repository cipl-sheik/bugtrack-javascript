import type { VueOptions } from './types';
export type VueIntegrationOptions = Partial<VueOptions>;
/**
 * Captures errors from Vue components (Vue 2 and 3) and traces component lifecycles. Call `BugTrack.init` before
 * `app.mount()`.
 */
export declare const vueIntegration: (integrationOptions?: Partial<VueOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Vue";
};
//# sourceMappingURL=integration.d.ts.map