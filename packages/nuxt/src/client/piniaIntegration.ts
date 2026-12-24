import type { IntegrationFn } from '@bugtrack/core';
import { consoleSandbox, defineIntegration } from '@bugtrack/core';
import { createBugTrackPiniaPlugin } from '@bugtrack/vue';

const INTEGRATION_NAME = 'Pinia';

type Pinia = { use: (plugin: ReturnType<typeof createBugTrackPiniaPlugin>) => void };

const _piniaIntegration = ((
  // `unknown` here as well because usePinia declares this type: `export declare const usePinia: () => unknown;`
  pinia: unknown | Pinia,
  options: Parameters<typeof createBugTrackPiniaPlugin>[0] = {},
) => {
  return {
    name: INTEGRATION_NAME,
    setup() {
      if (!pinia || (typeof pinia === 'object' && !('use' in pinia))) {
        consoleSandbox(() => {
          console.warn(
            '[BugTrack] The Pinia integration was added, but the passed parameter `pinia` has the wrong value. Make sure to enable Pinia by adding `"@pinia/nuxt"` to the Nuxt modules array and pass pinia to BugTrack with `piniaIntegration(usePinia())`. Current value of `pinia`:',
            pinia,
          );
        });
      } else {
        (pinia as Pinia).use(createBugTrackPiniaPlugin(options));
      }
    },
  };
}) satisfies IntegrationFn;

const definedPiniaIntegration = defineIntegration(_piniaIntegration);

/**
 * Adds Pinia store state to events and records store actions as breadcrumbs.
 *
 * This only works if "@pinia/nuxt" is added to the `modules` array.
 */
export const piniaIntegration: typeof definedPiniaIntegration = (pinia, options = {}) => {
  const integration = definedPiniaIntegration(pinia, options);
  // The first argument is the Pinia instance, so `defineIntegration` records that instead of the options.
  integration._options = options;

  return integration;
};
