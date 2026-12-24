import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      idleTimeout: 4000,
      enableLongTask: false,
      instrumentPageLoad: false,
      instrumentNavigation: false,
    }),
  ],
  tracesSampleRate: 1,
  // A plain (non-streamed) `beforeSendSpan` operates on the v1 `SpanJSON`. INP is sent as a v2 span,
  // so this verifies the static callback still runs and its changes are carried into the v2 span.
  beforeSendSpan: BugTrack.withStaticSpan(span => {
    if (span.op === 'ui.interaction.click') {
      span.description = 'scrubbed';
      span.data['custom.attribute'] = 'from-before-send-span';
    }

    return span;
  }),
  debug: true,
});

const client = BugTrack.getClient();

// Force page load transaction name to a testable value
BugTrack.startBrowserTracingPageLoadSpan(client, {
  name: 'test-url',
  attributes: {
    ['bugtrack.segment.name.source']: 'url',
  },
});
