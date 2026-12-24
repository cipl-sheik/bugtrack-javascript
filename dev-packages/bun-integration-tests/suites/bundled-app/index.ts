import * as BugTrack from '@bugtrack/bun';

BugTrack.init({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });

// eslint-disable-next-line no-console
console.log('BugTrack initialized');
