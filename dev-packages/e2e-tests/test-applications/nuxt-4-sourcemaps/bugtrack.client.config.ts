import * as BugTrack from '@bugtrack/nuxt';
import { useRuntimeConfig } from '#imports';

BugTrack.init({
  dsn: useRuntimeConfig().public.bugtrack.dsn,
  tracesSampleRate: 1.0,
});
