import type { VueIntegrationOptions } from '@bugtrack/vue';
type Options = Omit<VueIntegrationOptions, 'app' | 'Vue'>;
export type GlobalObjWithIntegrationOptions = {
    _bugtrackNuxtVueIntegrationOptions?: Options;
};
/**
 * Captures errors from Vue components in Nuxt apps and traces component lifecycles.
 */
export declare const vueIntegration: (options?: Options | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
export {};
//# sourceMappingURL=vueIntegration.d.ts.map