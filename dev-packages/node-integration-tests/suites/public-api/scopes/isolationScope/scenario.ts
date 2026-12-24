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
  BugTrack.getIsolationScope().setExtra('dd', 'dd');
  scope.setExtra('ee', 'ee');
  BugTrack.captureMessage('inner');
});

BugTrack.withIsolationScope(() => {
  BugTrack.getIsolationScope().setExtra('ff', 'ff');
  BugTrack.getCurrentScope().setExtra('gg', 'gg');
  BugTrack.captureMessage('inner_async_context');
});

BugTrack.captureMessage('outer_after');
