import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.setTag('tag_1', 'foo');
BugTrack.setTag('tag_2', Math.PI);
BugTrack.setTag('tag_3', false);
BugTrack.setTag('tag_4', null);
BugTrack.setTag('tag_5', undefined);
BugTrack.setTag('tag_6', -1);

BugTrack.captureMessage('primitive_tags');
