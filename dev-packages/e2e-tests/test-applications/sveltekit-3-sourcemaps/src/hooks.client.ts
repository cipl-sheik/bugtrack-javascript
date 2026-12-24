import * as BugTrack from '@bugtrack/sveltekit';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});

export const handleError = BugTrack.handleErrorWithBugTrack();
