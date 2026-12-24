import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

BugTrack.captureMessage('debug_message', 'debug');
BugTrack.captureMessage('info_message', 'info');
BugTrack.captureMessage('warning_message', 'warning');
BugTrack.captureMessage('error_message', 'error');
BugTrack.captureMessage('fatal_message', 'fatal');
BugTrack.captureMessage('log_message', 'log');
