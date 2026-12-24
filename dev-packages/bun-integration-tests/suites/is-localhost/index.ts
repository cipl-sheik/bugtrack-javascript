import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/bun';

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
});

const server = Bun.serve({
  port: 0,
  fetch() {
    BugTrack.startSpan({ name: 'child-span' }, () => {
      // noop
    });
    return new Response('Hello from Bun!');
  },
});

sendPortToRunner(server.port!);
