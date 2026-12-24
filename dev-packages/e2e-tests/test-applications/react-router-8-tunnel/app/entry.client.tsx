import * as BugTrack from '@bugtrack/react-router';
import { startTransition } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HydratedRouter } from 'react-router/dom';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  // The SDK serves it under the app's `basename`.
  tunnel: true,
  integrations: [BugTrack.reactRouterTracingIntegration()],
  tracesSampleRate: 1,
});

startTransition(() => {
  hydrateRoot(document, <HydratedRouter onError={BugTrack.bugtrackOnError} />);
});
