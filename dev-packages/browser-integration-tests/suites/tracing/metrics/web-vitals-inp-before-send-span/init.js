import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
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
  beforeSendSpan: span => {
    if (span.attributes['bugtrack.op'] === 'ui.interaction.click') {
      span.name = 'scrubbed';
      span.attributes['custom.attribute'] = 'from-before-send-span';
    }

    return span;
  },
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
