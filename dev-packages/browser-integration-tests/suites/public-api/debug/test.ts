/* eslint-disable no-console */
import type { ConsoleMessage } from '@playwright/test';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';

bugtrackTest('logs debug messages correctly', async ({ getLocalTestUrl, page }) => {
  const bundleKey = process.env.PW_BUNDLE || '';
  const hasDebug = !bundleKey.includes('_min');

  const url = await getLocalTestUrl({ testDir: __dirname });

  const consoleMessages: string[] = [];

  page.on('console', (msg: ConsoleMessage) => {
    consoleMessages.push(msg.text());
  });

  await page.goto(url);

  if (hasDebug) {
    // The initial session capture is deferred to the browser's idle period, so its
    // "Discarded session" warning is emitted asynchronously. Wait for it before
    // logging so the console message order stays deterministic.
    await expect
      .poll(() => consoleMessages)
      .toContain('BugTrack Logger [warn]: Discarded session because of missing or non-string release');
  }

  await page.evaluate(() => console.log('test log'));

  expect(consoleMessages).toEqual(
    hasDebug
      ? [
          'BugTrack Logger [log]: Integration installed: EventFilters',
          'BugTrack Logger [log]: Integration installed: FunctionToString',
          'BugTrack Logger [log]: Integration installed: ConversationId',
          'BugTrack Logger [log]: Integration installed: BrowserApiErrors',
          'BugTrack Logger [log]: Integration installed: Breadcrumbs',
          'BugTrack Logger [log]: Integration installed: Console',
          'BugTrack Logger [log]: Global Handler attached: onerror',
          'BugTrack Logger [log]: Global Handler attached: onunhandledrejection',
          'BugTrack Logger [log]: Integration installed: GlobalHandlers',
          'BugTrack Logger [log]: Integration installed: LinkedErrors',
          'BugTrack Logger [log]: Integration installed: Dedupe',
          'BugTrack Logger [log]: Integration installed: HttpContext',
          'BugTrack Logger [log]: Integration installed: CultureContext',
          'BugTrack Logger [log]: Integration installed: BrowserSession',
          'BugTrack Logger [warn]: Discarded session because of missing or non-string release',
          'test log',
        ]
      : ['[BugTrack] Cannot initialize SDK with `debug` option using a non-debug bundle.', 'test log'],
  );
});
