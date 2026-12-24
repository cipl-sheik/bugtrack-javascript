import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/bun';

// One scenario per process; the test picks the SDK setup through this variable.
const mode = process.env.BODY_MODE;

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
  ...(mode === 'explicit-small' && {
    dataCollection: { httpBodies: [] },
    integrations: integrations => [
      ...integrations.filter(integration => integration.name !== 'BunServer'),
      BugTrack.bunServerIntegration({ maxRequestBodySize: 'small' }),
    ],
  }),
  ...(mode === 'explicit-none' && {
    dataCollection: { httpBodies: ['incomingRequest'] },
    integrations: integrations => [
      ...integrations.filter(integration => integration.name !== 'BunServer'),
      BugTrack.bunServerIntegration({ maxRequestBodySize: 'none' }),
    ],
  }),
});

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    // Read the body after the SDK did, so the handler still gets the full payload.
    return new Response(await request.text());
  },
});

sendPortToRunner(server.port!);
