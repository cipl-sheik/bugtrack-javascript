import type { Integration, Options } from '@bugtrack/core';
/** Makes spans from the `nuxt.*` tracing channels. Nuxt publishes nothing when the `nuxt` channel group is off. */
export declare const nuxtTracingChannelIntegration: () => Integration & {
    name: string;
};
/** Adds the integration next to the defaults, so that an `integrations` function of the user can remove it. */
export declare function withNuxtTracingChannelIntegration(userIntegrations: Options['integrations']): (defaultIntegrations: Integration[]) => Integration[];
//# sourceMappingURL=nuxtTracingChannelIntegration.d.ts.map