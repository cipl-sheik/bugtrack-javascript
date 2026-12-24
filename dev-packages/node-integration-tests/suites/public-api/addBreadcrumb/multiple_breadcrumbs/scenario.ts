import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

BugTrack.addBreadcrumb({
  category: 'foo',
  message: 'bar',
  level: 'fatal',
});

BugTrack.addBreadcrumb({
  category: 'qux',
});

BugTrack.captureMessage('test_multi_breadcrumbs');
