import { UI_INTERACTION_CLICK } from '@bugtrack/conventions/op';
import { BROWSER_WEB_VITAL_INP_VALUE } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { hidePage, shouldSkipTracingTest } from '../../../../utils/helpers';
import {
  collectStreamedSpans,
  getSpanOp,
  getSpansFromEnvelope,
  waitForStreamedSpanEnvelope,
} from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('runs `beforeSendSpan` for the streamed INP span', async ({ browserName, getLocalTestUrl, page }) => {
  const supportedBrowsers = ['chromium'];

  if (!supportedBrowsers.includes(browserName)) {
    bugtrackTest.skip();
  }

  const spans = collectStreamedSpans(page);
  const url = await getLocalTestUrl({ testDir: __dirname });

  const spanEnvelopePromise = waitForStreamedSpanEnvelope(page, env =>
    getSpansFromEnvelope(env).some(span => getSpanOp(span) === UI_INTERACTION_CLICK),
  );

  await page.goto(url);

  await page.locator('[data-test-id=normal-button]').click();
  await expect(page.locator('.clicked[data-test-id=normal-button]')).toBeVisible();

  // Page hide to trigger INP
  await hidePage(page);

  await spanEnvelopePromise;
  await page.evaluate(() => (window as any).BugTrack.flush());
  const inpSpans = spans.filter(span => getSpanOp(span) === UI_INTERACTION_CLICK);
  expect(inpSpans).toHaveLength(1);
  const [inpSpan] = inpSpans;

  // The callback rewrote the name and added a custom attribute.
  expect(inpSpan.name).toBe('scrubbed');
  expect(inpSpan.attributes['custom.attribute']).toEqual({ value: 'from-before-send-span', type: 'string' });

  // The span is still a valid v2 INP span carrying its web vital value.
  const inpValue = inpSpan.attributes[BROWSER_WEB_VITAL_INP_VALUE]?.value as number;
  expect(inpValue).toBeGreaterThan(0);
});
