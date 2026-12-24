import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/bun';

// The target server the instrumented app makes outgoing fetch requests to. It
// echoes back the headers it received so the test can assert on trace propagation.
const targetServer = Bun.serve({
  port: 0,
  fetch(request) {
    const headers = Object.fromEntries(request.headers.entries());
    return Response.json({ headers });
  },
});

const targetUrl = `http://localhost:${targetServer.port}`;

BugTrack.init({
  environment: 'production',
  dsn: process.env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
  // Only the `/allowed` path is a propagation target (matching is substring-based),
  // so requests to `/disallowed` below must NOT receive bugtrack-trace/baggage headers.
  tracePropagationTargets: [`${targetUrl}/allowed`],
});

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/outgoing-fetch') {
      const response = await fetch(`${targetUrl}/allowed`);
      const data = await response.json();
      return Response.json(data);
    }

    if (url.pathname === '/outgoing-fetch-disallowed') {
      const response = await fetch(`${targetUrl}/disallowed`);
      const data = await response.json();
      return Response.json(data);
    }

    if (url.pathname === '/outgoing-fetch-error') {
      await fetch(`${targetUrl}/allowed`);
      BugTrack.captureException(new Error('fetch done'));
      return new Response('OK');
    }

    return new Response('Hello from Bun!');
  },
});

sendPortToRunner(server.port!);
