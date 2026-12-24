import * as BugTrack from '@bugtrack/nuxt';
import { usePinia, useRuntimeConfig } from '#imports';

BugTrack.init({
  traceLifecycle: useRuntimeConfig().public.traceLifecycle === 'static' ? 'static' : undefined,
  dsn: useRuntimeConfig().public.bugtrack.dsn,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.piniaIntegration(usePinia(), {
      actionTransformer: action => `${action}.transformed`,
      stateTransformer: state => ({
        transformed: true,
        ...state,
      }),
    }),
    BugTrack.vueIntegration({
      tracingOptions: {
        timeout: 500,
        trackComponents: true,
      },
    }),
  ],
});
