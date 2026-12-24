import * as BugTrack from '@bugtrack/react-router';
import { StrictMode, startTransition } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HydratedRouter } from 'react-router/dom';

BugTrack.init({
  initialScope: {
    user: { id: (window as unknown as { __E2E_TEST_ID__?: string }).__E2E_TEST_ID__ },
  },
  environment: 'qa', // dynamic sampling bias to keep transactions
  // todo: get this from env
  dsn: 'https://username@domain/123',
  tunnel: `http://localhost:3031/`, // proxy server
  integrations: [BugTrack.reactRouterTracingIntegration()],
  tracesSampleRate: 1.0,
  tracePropagationTargets: [/^\//],
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter onError={BugTrack.bugtrackOnError} />
    </StrictMode>,
  );
});
