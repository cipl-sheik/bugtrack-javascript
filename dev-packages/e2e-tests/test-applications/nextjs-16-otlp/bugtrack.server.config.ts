import * as BugTrack from '@bugtrack/nextjs';

BugTrack.init({
  environment: 'qa',
  dsn: process.env.NEXT_PUBLIC_E2E_TEST_DSN,
  tunnel: 'http://localhost:3031/', // proxy server

  // Errors only: no `tracesSampleRate`, so BugTrack starts no spans and sends no transactions.

  // The app brings its own OpenTelemetry SDK, which already owns the global tracer provider,
  // context manager and propagator.
  enableOpenTelemetrySetup: false,

  // Puts the active OpenTelemetry span's trace on everything BugTrack sends.
  integrations: [BugTrack.openTelemetryIntegration()],
});
