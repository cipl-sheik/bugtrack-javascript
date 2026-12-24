import * as BugTrack from '@bugtrack/nuxt';
import { useRuntimeConfig } from '#imports';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: useRuntimeConfig().public.bugtrack.dsn,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.vueIntegration({
      tracingOptions: {
        timeout: 500,
        trackComponents: true,
      },
    }),
  ],
});
