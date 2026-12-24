import * as BugTrack from '@bugtrack/sveltekit';

// SvelteKit 3 loads this file before the app, which is where `BugTrack.init` belongs.
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
