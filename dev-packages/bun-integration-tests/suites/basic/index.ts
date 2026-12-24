import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/bun';

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
});

const server = Bun.serve({
  port: 0,
  routes: {
    '/users/:id/error': () => {
      throw new Error('This is a test error from a Bun route');
    },
  },
  fetch(request) {
    const url = new URL(request.url);

    if (url.pathname.endsWith('/error')) {
      throw new Error('This is a test error from the Bun integration tests');
    }

    return new Response('Hello from Bun!');
  },
  error(_err) {
    return new Response('Internal Server Error', { status: 500 });
  },
});

sendPortToRunner(server.port!);
