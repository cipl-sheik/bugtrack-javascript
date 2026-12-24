import { UI_INTERACTION_CLICK } from '@bugtrack/conventions/op';
import {
  BROWSER_WEB_VITAL_INP_VALUE,
  BUGTRACK_IS_LOCALHOST,
  BUGTRACK_ORIGIN,
  BUGTRACK_OP,
  UI_COMPONENT_NAME,
  BROWSER_WEB_VITAL_INP_TARGET,
  BUGTRACK_EXCLUSIVE_TIME,
  BROWSER_WEB_VITAL_INP_INTERACTION_TYPE,
  BROWSER_WEB_VITAL_INP_INPUT_DELAY,
  BROWSER_WEB_VITAL_INP_PROCESSING_DURATION,
  BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY,
  BROWSER_NAVIGATION_TYPE,
  BUGTRACK_TRANSACTION,
  BUGTRACK_SEGMENT_NAME,
  USER_AGENT_ORIGINAL,
  BUGTRACK_PAGELOAD_SPAN_ID,
  BUGTRACK_TRACE_LIFECYCLE,
  BUGTRACK_SEGMENT_ID,
  BUGTRACK_SDK_NAME,
  BUGTRACK_SDK_VERSION,
  BUGTRACK_ENVIRONMENT,
} from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SDK_VERSION } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { hidePage, shouldSkipTracingTest } from '../../../../utils/helpers';
import {
  collectStreamedSpans,
  getSpanOp,
  getSpansFromEnvelope,
  waitForStreamedSpanEnvelope,
} from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

const supportedBrowsers = ['chromium'];

bugtrackTest(
  'captures INP with correct target name when navigation keeps DOM element',
  async ({ browserName, getLocalTestUrl, page }) => {
    if (!supportedBrowsers.includes(browserName)) {
      bugtrackTest.skip();
    }

    const spans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spanEnvelopePromise = waitForStreamedSpanEnvelope(page, env =>
      getSpansFromEnvelope(env).some(span => getSpanOp(span) === UI_INTERACTION_CLICK),
    );

    await page.goto(url);

    // Simulating route change (keeping <nav> in DOM)
    await page.locator('[data-test-id=nav-link-keepDOM]').click();
    await expect(page.locator('.navigated')).toBeVisible();

    // Page hide to trigger INP
    await hidePage(page);

    const spanEnvelope = await spanEnvelopePromise;
    const envelopeHeader = spanEnvelope[0];
    const itemHeader = spanEnvelope[1][0][0];
    await page.evaluate(() => (window as any).BugTrack.flush());
    const inpSpans = spans.filter(span => getSpanOp(span) === UI_INTERACTION_CLICK);
    expect(inpSpans).toHaveLength(1);
    const [inpSpan] = inpSpans;

    const traceId = envelopeHeader.trace!.trace_id;
    expect(traceId).toMatch(/^[\da-f]{32}$/);

    expect(envelopeHeader).toEqual({
      sdk: { name: 'bugtrack.javascript.browser', version: SDK_VERSION },
      sent_at: expect.any(String),
      trace: {
        environment: 'production',
        public_key: 'public',
        sample_rand: expect.any(String),
        sample_rate: '1',
        sampled: 'true',
        trace_id: traceId,
      },
    });

    expect(itemHeader).toEqual({
      type: 'span',
      item_count: getSpansFromEnvelope(spanEnvelope).length,
      content_type: 'application/vnd.bugtrack.items.span.v2+json',
    });

    const inpValue = inpSpan.attributes[BROWSER_WEB_VITAL_INP_VALUE]?.value as number;
    expect(inpValue).toBeGreaterThan(0);

    const pageloadSpanId = inpSpan.parent_span_id;

    expect(inpSpan).toEqual({
      name: 'NavigationLink',
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      trace_id: traceId,
      parent_span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: false,
      status: 'ok',
      attributes: {
        [BUGTRACK_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [BUGTRACK_ORIGIN]: { value: 'auto.ui.browser.inp', type: 'string' },
        [BUGTRACK_OP]: { value: UI_INTERACTION_CLICK, type: 'string' },
        [UI_COMPONENT_NAME]: { value: 'NavigationLink', type: 'string' },
        [BROWSER_WEB_VITAL_INP_TARGET]: { value: 'body > nav#navigation > NavigationLink', type: 'string' },
        [BUGTRACK_EXCLUSIVE_TIME]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_VALUE]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_INTERACTION_TYPE]: { value: 'click', type: 'string' },
        [BROWSER_WEB_VITAL_INP_INPUT_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PROCESSING_DURATION]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_NAVIGATION_TYPE]: { value: 'navigate', type: 'string' },
        [BUGTRACK_TRANSACTION]: { value: 'test-url', type: 'string' },
        [BUGTRACK_SEGMENT_NAME]: { value: 'test-url', type: 'string' },
        [USER_AGENT_ORIGINAL]: { value: expect.stringContaining('Chrome'), type: 'string' },
        [BUGTRACK_PAGELOAD_SPAN_ID]: { value: pageloadSpanId, type: 'string' },
        [BUGTRACK_TRACE_LIFECYCLE]: { value: 'stream', type: 'string' },
        [BUGTRACK_SEGMENT_ID]: { value: pageloadSpanId, type: 'string' },
        [BUGTRACK_SDK_NAME]: { value: 'bugtrack.javascript.browser', type: 'string' },
        [BUGTRACK_SDK_VERSION]: { value: SDK_VERSION, type: 'string' },
        [BUGTRACK_ENVIRONMENT]: { value: 'production', type: 'string' },
      },
    });
  },
);

bugtrackTest(
  'captures INP with the component name when navigation removes element from DOM',
  async ({ browserName, getLocalTestUrl, page }) => {
    if (!supportedBrowsers.includes(browserName)) {
      bugtrackTest.skip();
    }

    const spans = collectStreamedSpans(page);
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spanEnvelopePromise = waitForStreamedSpanEnvelope(page, env =>
      getSpansFromEnvelope(env).some(span => getSpanOp(span) === UI_INTERACTION_CLICK),
    );

    await page.goto(url);

    // Simulating route change (also changing <nav> in DOM)
    await page.locator('[data-test-id=nav-link-changeDOM]').click();
    await expect(page.locator('.navigated')).toBeVisible();

    // Page hide to trigger INP
    await hidePage(page);

    const spanEnvelope = await spanEnvelopePromise;
    const envelopeHeader = spanEnvelope[0];
    const itemHeader = spanEnvelope[1][0][0];
    await page.evaluate(() => (window as any).BugTrack.flush());
    const inpSpans = spans.filter(span => getSpanOp(span) === UI_INTERACTION_CLICK);
    expect(inpSpans).toHaveLength(1);
    const [inpSpan] = inpSpans;

    const traceId = envelopeHeader.trace!.trace_id;
    expect(traceId).toMatch(/^[\da-f]{32}$/);

    expect(envelopeHeader).toEqual({
      sdk: { name: 'bugtrack.javascript.browser', version: SDK_VERSION },
      sent_at: expect.any(String),
      trace: {
        environment: 'production',
        public_key: 'public',
        sample_rand: expect.any(String),
        sample_rate: '1',
        sampled: 'true',
        trace_id: traceId,
      },
    });

    expect(itemHeader).toEqual({
      type: 'span',
      item_count: getSpansFromEnvelope(spanEnvelope).length,
      content_type: 'application/vnd.bugtrack.items.span.v2+json',
    });

    const inpValue = inpSpan.attributes[BROWSER_WEB_VITAL_INP_VALUE]?.value as number;
    expect(inpValue).toBeGreaterThan(0);

    const pageloadSpanId = inpSpan.parent_span_id;

    expect(inpSpan).toEqual({
      name: 'NavigationLink',
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      parent_span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      is_segment: false,
      status: 'ok',
      attributes: {
        [BUGTRACK_IS_LOCALHOST]: { value: false, type: 'boolean' },
        [BUGTRACK_ORIGIN]: { value: 'auto.ui.browser.inp', type: 'string' },
        [BUGTRACK_OP]: { value: UI_INTERACTION_CLICK, type: 'string' },
        [BROWSER_WEB_VITAL_INP_TARGET]: { value: 'body > nav#navigation > NavigationLink', type: 'string' },
        [UI_COMPONENT_NAME]: { value: 'NavigationLink', type: 'string' },
        [BUGTRACK_EXCLUSIVE_TIME]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_VALUE]: { value: inpValue, type: expect.stringMatching(/^(integer)|(double)$/) },
        [BROWSER_WEB_VITAL_INP_INTERACTION_TYPE]: { value: 'click', type: 'string' },
        [BROWSER_WEB_VITAL_INP_INPUT_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PROCESSING_DURATION]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_WEB_VITAL_INP_PRESENTATION_DELAY]: {
          value: expect.any(Number),
          type: expect.stringMatching(/^(integer)|(double)$/),
        },
        [BROWSER_NAVIGATION_TYPE]: { value: 'navigate', type: 'string' },
        [BUGTRACK_TRANSACTION]: { value: 'test-url', type: 'string' },
        [BUGTRACK_SEGMENT_NAME]: { value: 'test-url', type: 'string' },
        [USER_AGENT_ORIGINAL]: { value: expect.stringContaining('Chrome'), type: 'string' },
        [BUGTRACK_PAGELOAD_SPAN_ID]: { value: pageloadSpanId, type: 'string' },
        [BUGTRACK_TRACE_LIFECYCLE]: { value: 'stream', type: 'string' },
        [BUGTRACK_SEGMENT_ID]: { value: pageloadSpanId, type: 'string' },
        [BUGTRACK_SDK_NAME]: { value: 'bugtrack.javascript.browser', type: 'string' },
        [BUGTRACK_SDK_VERSION]: { value: SDK_VERSION, type: 'string' },
        [BUGTRACK_ENVIRONMENT]: { value: 'production', type: 'string' },
      },
    });
  },
);
