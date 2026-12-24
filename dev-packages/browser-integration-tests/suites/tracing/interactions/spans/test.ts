import { expect } from '@playwright/test';
import { SDK_VERSION } from '@bugtrack/core';
import {
  BUGTRACK_IS_LOCALHOST,
  CULTURE_CALENDAR,
  CULTURE_LOCALE,
  CULTURE_TIMEZONE,
  URL_FULL,
  BROWSER_WEB_VITAL_INP_TARGET,
  BUGTRACK_IDLE_SPAN_FINISH_REASON,
  BUGTRACK_SEGMENT_ID,
  BUGTRACK_SEGMENT_NAME,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  BUGTRACK_SDK_NAME,
  BUGTRACK_SDK_VERSION,
  BUGTRACK_TRACE_LIFECYCLE,
  USER_AGENT_ORIGINAL,
  URL_PATH,
  BUGTRACK_ENVIRONMENT,
  BUGTRACK_SDK_INTEGRATIONS,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('captures streamed interaction span tree. @firefox', async ({ browserName, getLocalTestUrl, page }) => {
  const supportedBrowsers = ['chromium', 'firefox'];

  bugtrackTest.skip(!supportedBrowsers.includes(browserName));
  const url = await getLocalTestUrl({ testDir: __dirname });

  const spans = collectStreamedSpans(page);
  const interactionPromise = waitForStreamedSpan(
    page,
    span => span.is_segment && getSpanOp(span) === 'ui.action.click',
  );

  const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

  await page.goto(url);

  // wait for pageload span to finish before clicking the interaction button
  const pageloadSpan = await pageloadSpanPromise;

  await page.locator('[data-test-id=interaction-button]').click();
  await page.locator('.clicked[data-test-id=interaction-button]').isVisible();

  const interactionSegmentSpan = await interactionPromise;
  await page.evaluate(() => (window as any).BugTrack.flush());
  const interactionSpanTree = spans.filter(
    span =>
      span.span_id === interactionSegmentSpan.span_id ||
      span.attributes[BUGTRACK_SEGMENT_ID]?.value === interactionSegmentSpan.span_id,
  );

  expect(interactionSegmentSpan).toEqual({
    attributes: {
      [BUGTRACK_IS_LOCALHOST]: { value: false, type: 'boolean' },
      [BUGTRACK_TRACE_LIFECYCLE]: {
        type: 'string',
        value: 'stream',
      },
      [CULTURE_CALENDAR]: {
        type: 'string',
        value: expect.any(String),
      },
      [CULTURE_LOCALE]: {
        type: 'string',
        value: expect.any(String),
      },
      [CULTURE_TIMEZONE]: {
        type: 'string',
        value: expect.any(String),
      },
      [USER_AGENT_ORIGINAL]: {
        type: 'string',
        value: expect.any(String),
      },
      [URL_FULL]: {
        type: 'string',
        value: expect.any(String),
      },
      [URL_PATH]: {
        type: 'string',
        value: '/index.html',
      },
      [BUGTRACK_IDLE_SPAN_FINISH_REASON]: {
        type: 'string',
        value: 'idleTimeout',
      },
      [BUGTRACK_OP]: {
        type: 'string',
        value: 'ui.action.click',
      },
      [BUGTRACK_ORIGIN]: {
        type: 'string',
        value: 'auto.browser.interactions',
      },
      [BUGTRACK_SDK_NAME]: {
        type: 'string',
        value: 'bugtrack.javascript.browser',
      },
      [BUGTRACK_SDK_VERSION]: {
        type: 'string',
        value: SDK_VERSION,
      },
      [BUGTRACK_SDK_INTEGRATIONS]: {
        type: 'array',
        value: expect.arrayContaining(['BrowserTracing', 'SpanStreaming']),
      },
      [BUGTRACK_SEGMENT_ID]: {
        type: 'string',
        value: interactionSegmentSpan!.span_id,
      },
      [BUGTRACK_SEGMENT_NAME]: {
        type: 'string',
        value: 'Click',
      },
      [BUGTRACK_SEGMENT_NAME_SOURCE]: {
        type: 'string',
        value: 'custom',
      },
      [BUGTRACK_ENVIRONMENT]: {
        type: 'string',
        value: 'production',
      },
    },
    end_timestamp: expect.any(Number),
    is_segment: true,
    name: 'Click',
    span_id: interactionSegmentSpan!.span_id,
    start_timestamp: expect.any(Number),
    status: 'ok',
    trace_id: pageloadSpan.trace_id, // same trace id as pageload
  });

  const loAFSpans = interactionSpanTree.filter(span => getSpanOp(span)?.startsWith('ui.long_animation_frame'));
  expect(loAFSpans).toHaveLength(browserName === 'chromium' ? 1 : 0);

  const interactionSpan = interactionSpanTree.find(span => getSpanOp(span) === 'ui.interaction.click');
  expect(interactionSpan).toEqual({
    attributes: {
      [BUGTRACK_IS_LOCALHOST]: { value: false, type: 'boolean' },
      [BUGTRACK_TRACE_LIFECYCLE]: {
        type: 'string',
        value: 'stream',
      },
      [BUGTRACK_OP]: {
        type: 'string',
        value: 'ui.interaction.click',
      },
      [USER_AGENT_ORIGINAL]: {
        type: 'string',
        value: expect.any(String),
      },
      [BUGTRACK_ORIGIN]: {
        type: 'string',
        value: 'auto.browser.interactions',
      },
      [BUGTRACK_SDK_NAME]: {
        type: 'string',
        value: 'bugtrack.javascript.browser',
      },
      [BUGTRACK_SDK_VERSION]: {
        type: 'string',
        value: SDK_VERSION,
      },
      [BUGTRACK_SEGMENT_ID]: {
        type: 'string',
        value: interactionSegmentSpan!.span_id,
      },
      [BUGTRACK_SEGMENT_NAME]: {
        type: 'string',
        value: 'Click',
      },
      [BUGTRACK_ENVIRONMENT]: {
        type: 'string',
        value: 'production',
      },
      [BROWSER_WEB_VITAL_INP_TARGET]: {
        type: 'string',
        value: 'body > button.clicked',
      },
    },
    end_timestamp: expect.any(Number),
    is_segment: false,
    name: 'Click',
    parent_span_id: interactionSegmentSpan!.span_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
    start_timestamp: expect.any(Number),
    status: 'ok',
    trace_id: pageloadSpan.trace_id, // same trace id as pageload
  });

  const interactionSpanDuration = (interactionSpan!.end_timestamp - interactionSpan!.start_timestamp) * 1000;
  expect(interactionSpanDuration).toBeGreaterThan(65);
  expect(interactionSpanDuration).toBeLessThan(200);
  expect(interactionSpan?.status).toBe('ok');
});
