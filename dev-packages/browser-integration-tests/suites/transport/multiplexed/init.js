import * as BugTrack from '@bugtrack/browser';
import { makeMultiplexedTransport } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: makeMultiplexedTransport(BugTrack.makeFetchTransport, ({ getEvent }) => {
    const event = getEvent('event');

    if (event.tags.to === 'a') {
      return ['https://public@dsn.ingest.bugtrack.io/1337'];
    } else if (event.tags.to === 'b') {
      return ['https://public@dsn.ingest.bugtrack.io/1337'];
    } else {
      throw new Error('Unknown destination');
    }
  }),
});
