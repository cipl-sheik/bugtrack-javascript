import * as BugTrack from '@bugtrack/node';
import { waitForDebuggerReady } from '@bugtrack-internal/test-utils';

setTimeout(() => {
  process.exit();
}, 10000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [BugTrack.anrIntegration({ captureStackTrace: true, anrThreshold: 100 })],
});

BugTrack.setUser({ email: 'person@home.com' });
BugTrack.addBreadcrumb({ message: 'important message!' });

function longWork() {
  let n = 1;
  for (let i = 0; i < 2000000000; i++) {
    n = (n * 1103515245 + 12345) % 2147483648;
  }
  return n;
}

waitForDebuggerReady(() => {
  longWork();
});
