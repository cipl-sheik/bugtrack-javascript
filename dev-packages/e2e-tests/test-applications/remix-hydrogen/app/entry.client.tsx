import { RemixBrowser, useLocation, useMatches } from '@remix-run/react';
import * as BugTrack from '@bugtrack/remix/cloudflare';
import { StrictMode, startTransition } from 'react';
import { useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  // Could not find a working way to set the DSN in the browser side from the environment variables
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      useEffect,
      useLocation,
      useMatches,
    }),
  ],

  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/', // proxy server
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <RemixBrowser />
    </StrictMode>,
  );
});
