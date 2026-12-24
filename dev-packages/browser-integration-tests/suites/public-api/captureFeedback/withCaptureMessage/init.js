import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  beforeSend(event) {
    BugTrack.captureFeedback({
      associatedEventId: event.event_id,
      name: 'John Doe',
      email: 'john@doe.com',
      message: 'This feedback should be attached associated with the captured message',
    });
    return event;
  },
});
