import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, extractTraceparentData, parseBaggageHeader } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../../utils/fixtures';
import { shouldSkipTracingTest, waitForTracingHeadersOnUrl } from '../../../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpanEnvelope } from '../../../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest.describe('When `consistentTraceSampling` is `true`', () => {
  bugtrackTest('continues sampling decision from initial pageload span', async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadSpan, pageloadSampleRand } = await bugtrackTest.step('Initial pageload', async () => {
      const pageloadEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'pageload'),
      );
      await page.goto(url);

      const envelope = await pageloadEnvelopePromise;
      const pageloadSampleRand = Number(envelope[0].trace?.sample_rand);
      const pageloadSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'pageload')!;

      expect(pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]?.value).toBe(1);
      expect(Number.isNaN(pageloadSampleRand)).toBe(false);
      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);
      expect(pageloadSampleRand).toBeLessThanOrEqual(1);

      return { pageloadSpan, pageloadSampleRand };
    });

    const customTraceSpan = await bugtrackTest.step('Custom trace', async () => {
      const customEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'custom'),
      );
      await page.locator('#btn1').click();
      const envelope = await customEnvelopePromise;
      const span = envelope[1][0][1].items.find(s => getSpanOp(s) === 'custom')!;

      expect(span.trace_id).not.toEqual(pageloadSpan.trace_id);
      // although we "continue the trace" from pageload, this is actually a root span,
      // so there must not be a parent span id
      expect(span.parent_span_id).toBeUndefined();

      expect(Number(envelope[0].trace?.sample_rand)).toBe(pageloadSampleRand);

      return span;
    });

    await bugtrackTest.step('Navigation', async () => {
      const navigationEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'navigation'),
      );
      await page.goto(`${url}#foo`);
      const envelope = await navigationEnvelopePromise;
      const navSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'navigation')!;

      expect(navSpan.trace_id).not.toEqual(customTraceSpan.trace_id);
      expect(navSpan.trace_id).not.toEqual(pageloadSpan.trace_id);

      expect(navSpan.links).toEqual([
        {
          trace_id: customTraceSpan.trace_id,
          span_id: customTraceSpan.span_id,
          sampled: true,
          attributes: {
            [BUGTRACK_LINK_TYPE]: {
              type: 'string',
              value: 'previous_trace',
            },
          },
        },
      ]);
      expect(navSpan.parent_span_id).toBeUndefined();

      expect(Number(envelope[0].trace?.sample_rand)).toBe(pageloadSampleRand);
    });
  });

  bugtrackTest('Propagates continued sampling decision to outgoing requests', async ({ page, getLocalTestUrl }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadSpan, pageloadSampleRand } = await bugtrackTest.step('Initial pageload', async () => {
      const pageloadEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'pageload'),
      );
      await page.goto(url);

      const envelope = await pageloadEnvelopePromise;
      const pageloadSampleRand = Number(envelope[0].trace?.sample_rand);

      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);
      expect(pageloadSampleRand).toBeLessThanOrEqual(1);
      expect(Number.isNaN(pageloadSampleRand)).toBe(false);

      const pageloadSpan = envelope[1][0][1].items.find(s => getSpanOp(s) === 'pageload')!;

      expect(pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]?.value).toBe(1);

      return { pageloadSpan, pageloadSampleRand };
    });

    await bugtrackTest.step('Make fetch request', async () => {
      const fetchEnvelopePromise = waitForStreamedSpanEnvelope(
        page,
        env => !!env[1][0][1].items.find(s => getSpanOp(s) === 'custom'),
      );
      const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');

      await page.locator('#btn2').click();

      const { baggage, bugtrackTrace } = await tracingHeadersPromise;
      const fetchEnvelope = await fetchEnvelopePromise;

      const fetchTraceSampleRand = Number(fetchEnvelope[0].trace?.sample_rand);
      const fetchTraceSpans = fetchEnvelope[1][0][1].items;
      const fetchTraceSpan = fetchTraceSpans.find(s => getSpanOp(s) === 'custom')!;
      const httpClientSpan = fetchTraceSpans.find(s => getSpanOp(s) === 'http.client');

      expect(fetchTraceSampleRand).toBe(pageloadSampleRand);

      expect(fetchTraceSpan.attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]?.value).toEqual(
        pageloadSpan.attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]?.value,
      );
      expect(fetchTraceSpan.trace_id).not.toEqual(pageloadSpan.trace_id);

      expect(bugtrackTrace).toBeDefined();
      expect(baggage).toBeDefined();

      expect(extractTraceparentData(bugtrackTrace)).toEqual({
        traceId: fetchTraceSpan.trace_id,
        parentSpanId: httpClientSpan?.span_id,
        parentSampled: true,
      });

      expect(parseBaggageHeader(baggage)).toEqual({
        'bugtrack-environment': 'production',
        'bugtrack-public_key': 'public',
        'bugtrack-sample_rand': `${pageloadSampleRand}`,
        'bugtrack-sample_rate': '1',
        'bugtrack-sampled': 'true',
        'bugtrack-trace_id': fetchTraceSpan.trace_id,
        'bugtrack-transaction': 'custom root span 2',
      });
    });
  });
});
