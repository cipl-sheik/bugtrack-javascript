import * as BugTrack from '@bugtrack/node';
import { longWork } from './long-work.js';

// Wait for BugTrack to be fully initialized before blocking.
// This prevents flaky tests on slow CI where the fixed 10s delay
// might fire before the native polling has started.
async function waitForBugTrackReady(timeoutMs = 30_000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const client = BugTrack.getClient();
    if (client?.getIntegrationByName('ThreadBlocked')) {
      // Integration is installed, wait a bit for polling to start
      // (polling starts via setImmediate in afterAllSetup)
      await new Promise(resolve => setTimeout(resolve, 1000));
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Timeout - the test will fail anyway since no event will be sent
}

waitForBugTrackReady().then(() => {
  longWork();
});
