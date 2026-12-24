import { expect, test } from '@playwright/test';

test('Initially loaded page contains trace meta tags from backend trace', async ({ page }) => {
  await page.goto('/');

  const bugtrackTraceMetaTag = page.locator('meta[name="bugtrack-trace"]').first();
  const bugtrackTraceContent = await bugtrackTraceMetaTag.getAttribute('content');

  const baggageMetaTag = page.locator('meta[name="baggage"]').first();
  const baggageContent = await baggageMetaTag.getAttribute('content');

  // ensure that we do not pass a sampled -1 or -0 flag at the end:
  expect(bugtrackTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}$/);

  expect(baggageContent?.length).toBeGreaterThan(0);

  const traceId = bugtrackTraceContent!.split('-')[0];

  expect(baggageContent).toContain('bugtrack-environment=qa');
  expect(baggageContent).toContain(`bugtrack-trace_id=${traceId}`);
  // ensure baggage also doesn't contain a sampled flag
  expect(baggageContent).not.toContain('bugtrack-sampled=');
});
