import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
  beforeSendSpan: span => {
    if (span.attributes['bugtrack.op'] === 'pageload') {
      span.name = 'customPageloadSpanName';
      span.links = [
        {
          context: {
            traceId: '123',
            spanId: '456',
          },
          attributes: {
            'bugtrack.link.type': 'custom_link',
          },
        },
      ];
      span.attributes['bugtrack.custom_attribute'] = 'customAttributeValue';
      span.status = 'something';
    }
    return span;
  },
});
