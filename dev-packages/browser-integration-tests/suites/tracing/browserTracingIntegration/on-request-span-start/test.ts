import { BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('should call onRequestSpanStart hook', async ({ browserName, getLocalTestUrl, page }) => {
  const supportedBrowsers = ['chromium', 'firefox'];

  if (!supportedBrowsers.includes(browserName)) {
    bugtrackTest.skip();
  }

  await page.route('http://bugtrack-test-site-fetch.example/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '',
    });
  });
  await page.route('http://bugtrack-test-site-xhr.example/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '',
    });
  });

  const url = await getLocalTestUrl({ testDir: __dirname });

  const spans = collectStreamedSpans(page);
  await waitForStreamedSpanAndTraceHeaderOnUrl(page, url, span => getSpanOp(span) === 'pageload');
  await page.evaluate(() => (window as any).BugTrack.flush());

  expect(spans).toContainEqual(
    expect.objectContaining({
      attributes: expect.objectContaining({
        [BUGTRACK_OP]: { type: 'string', value: 'http.client' },
        'hook.called.headers': { type: 'string', value: 'xhr' },
      }),
    }),
  );

  expect(spans).toContainEqual(
    expect.objectContaining({
      attributes: expect.objectContaining({
        [BUGTRACK_OP]: { type: 'string', value: 'http.client' },
        'hook.called.headers': { type: 'string', value: 'fetch' },
      }),
    }),
  );
});
