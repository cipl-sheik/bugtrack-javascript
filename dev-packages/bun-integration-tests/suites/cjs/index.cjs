const BugTrack = require('@bugtrack/bun');
const { sendPortToRunner } = require('@bugtrack-internal/node-integration-tests');

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
});

const server = Bun.serve({
  port: 0,
  fetch() {
    throw new Error('This is a test error from a CommonJS Bun app');
  },
  error() {
    return new Response('Internal Server Error', { status: 500 });
  },
});

sendPortToRunner(server.port);
