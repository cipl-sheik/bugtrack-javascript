import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

const globalScope = BugTrack.getGlobalScope();
const isolationScope = BugTrack.getIsolationScope();
const currentScope = BugTrack.getCurrentScope();

globalScope.setExtra('aa', 'aa');
isolationScope.setExtra('bb', 'bb');
currentScope.setExtra('cc', 'cc');

BugTrack.captureMessage('outer_before');

BugTrack.withScope(scope => {
  scope.setExtra('dd', 'dd');
  BugTrack.captureMessage('inner');
});

BugTrack.captureMessage('outer_after');
