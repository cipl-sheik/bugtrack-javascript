import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipReplayTest, waitForReplayRequest } from '../../../utils/replayHelpers';

bugtrackTest.skip(shouldSkipReplayTest());

bugtrackTest('should output logger messages', async ({ getLocalTestUrl, page }) => {
  // In minified bundles we do not have logger messages, so we skip the test
  if ((process.env.PW_BUNDLE || '').includes('_min')) {
    bugtrackTest.skip();
  }

  const messages: string[] = [];

  page.on('console', message => {
    messages.push(message.text());
  });

  const reqPromise0 = waitForReplayRequest(page, 0);

  const url = await getLocalTestUrl({ testDir: __dirname });

  await Promise.all([page.goto(url), reqPromise0]);

  expect(messages).toContain('BugTrack Logger [log]: Integration installed: Replay');
  expect(messages).toContain('BugTrack Logger [log]: [Replay]  Creating new session');
  expect(messages).toContain('BugTrack Logger [log]: [Replay]  Starting replay in session mode');
  expect(messages).toContain('BugTrack Logger [log]: [Replay]  Using compression worker');
});
