import * as BugTrack from '@bugtrack/solidstart';
import { mount, StartClient } from '@solidjs/start/client';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
});

mount(() => <StartClient />, document.getElementById('app')!);
