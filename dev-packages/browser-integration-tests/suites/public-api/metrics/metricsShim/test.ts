import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';

bugtrackTest('exports a shim metrics namespace for non-metrics bundles', async ({ getLocalTestUrl, page }) => {
  const bundle = process.env.PW_BUNDLE;

  // Only run this for CDN bundles that do NOT include metrics
  // Skip minified bundles because DEBUG_BUILD is false and warnings won't appear
  if (!bundle?.startsWith('bundle') || bundle.includes('metrics') || bundle.includes('min')) {
    bugtrackTest.skip();
  }

  const consoleMessages: string[] = [];
  page.on('console', msg => consoleMessages.push(msg.text()));

  let requestCount = 0;
  await page.route(/^https:\/\/dsn\.ingest\.bugtrack\.io\//, route => {
    requestCount++;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'test-id' }),
    });
  });

  const url = await getLocalTestUrl({ testDir: __dirname, skipDsnRouteHandler: true });

  await page.goto(url);

  // Wait a bit to ensure no requests are made
  await page.waitForTimeout(500);

  expect(requestCount).toBe(0);

  expect(consoleMessages).toContain('You are using BugTrack.metrics.* even though this bundle does not include metrics.');
});
