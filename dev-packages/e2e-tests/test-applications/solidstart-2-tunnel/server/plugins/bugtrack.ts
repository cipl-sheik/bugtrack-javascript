import * as BugTrack from '@bugtrack/solidstart';
import { definePlugin } from 'nitro';

export default definePlugin(() => {
  BugTrack.init({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [BugTrack.serveTunnelIntegration()],
    tracesSampleRate: 1,
  });
});
