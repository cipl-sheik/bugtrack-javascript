import * as BugTrack from '@bugtrack/node';
import * as path from 'path';
import * as url from 'url';
import { waitForDebuggerReady } from '@bugtrack-internal/test-utils';

global._bugtrackDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

setTimeout(() => {
  process.exit();
}, 10000);

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  integrations: [BugTrack.anrIntegration({ captureStackTrace: true, anrThreshold: 100, appRootPath: __dirname })],
});

BugTrack.setUser({ email: 'person@home.com' });
BugTrack.addBreadcrumb({ message: 'important message!' });

function longWork() {
  // Busy-block the event loop with pure-JS work. The ANR worker samples the main thread via the
  // inspector, which can only pause at a JS safepoint; inside a native call like `crypto.pbkdf2Sync`
  // the pause resolves only after the call returns, so the sample can miss `longWork` and land in
  // timer internals instead. Pure-JS work keeps `longWork` on the sampled stack for the whole block.
  const start = Date.now();
  let n = 1;
  while (Date.now() - start < 1000) {
    n = (n * 1103515245 + 12345) % 2147483648;
  }
  return n;
}

waitForDebuggerReady(() => {
  longWork();
});
