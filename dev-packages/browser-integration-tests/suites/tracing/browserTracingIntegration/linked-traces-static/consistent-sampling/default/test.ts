import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { extractTraceparentData, parseBaggageHeader, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../../utils/fixtures';
import {
  eventAndTraceHeaderRequestParser,
  shouldSkipTracingTest,
  waitForTracingHeadersOnUrl,
  waitForTransactionRequest,
} from '../../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest.describe('When `consistentTraceSampling` is `true`', () => {
  bugtrackTest('Continues sampling decision from initial pageload', async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadTraceContext, pageloadSampleRand } = await bugtrackTest.step('Initial pageload', async () => {
      const pageloadRequestPromise = waitForTransactionRequest(page, evt => {
        return evt.contexts?.trace?.op === 'pageload';
      });
      await page.goto(url);

      const res = eventAndTraceHeaderRequestParser(await pageloadRequestPromise);
      const pageloadSampleRand = Number(res[1]?.sample_rand);
      const pageloadTraceContext = res[0].contexts?.trace;

      expect(pageloadTraceContext?.data?.[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]).toBe(1);
      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);

      return { pageloadTraceContext: res[0].contexts?.trace, pageloadSampleRand };
    });

    const customTraceContext = await bugtrackTest.step('Custom trace', async () => {
      const customTrace1RequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'custom');
      await page.locator('#btn1').click();
      const [customTrace1Event, customTraceTraceHeader] = eventAndTraceHeaderRequestParser(
        await customTrace1RequestPromise,
      );

      const customTraceContext = customTrace1Event.contexts?.trace;

      expect(customTraceContext?.trace_id).not.toEqual(pageloadTraceContext?.trace_id);
      // although we "continue the trace" from pageload, this is actually a root span,
      // so there must not be a parent span id
      expect(customTraceContext?.parent_span_id).toBeUndefined();

      expect(pageloadSampleRand).toEqual(Number(customTraceTraceHeader?.sample_rand));

      return customTraceContext;
    });

    await bugtrackTest.step('Navigation', async () => {
      const navigation1RequestPromise = waitForTransactionRequest(
        page,
        evt => evt.contexts?.trace?.op === 'navigation',
      );
      await page.goto(`${url}#foo`);
      const [navigationEvent, navigationTraceHeader] = eventAndTraceHeaderRequestParser(
        await navigation1RequestPromise,
      );
      const navTraceContext = navigationEvent.contexts?.trace;

      expect(navTraceContext?.trace_id).not.toEqual(customTraceContext?.trace_id);
      expect(navTraceContext?.trace_id).not.toEqual(pageloadTraceContext?.trace_id);

      expect(navTraceContext?.links).toEqual([
        {
          trace_id: customTraceContext?.trace_id,
          span_id: customTraceContext?.span_id,
          sampled: true,
          attributes: {
            [BUGTRACK_LINK_TYPE]: 'previous_trace',
          },
        },
      ]);
      expect(navTraceContext?.parent_span_id).toBeUndefined();

      expect(pageloadSampleRand).toEqual(Number(navigationTraceHeader?.sample_rand));
    });
  });

  bugtrackTest('Propagates continued sampling decision to outgoing requests', async ({ page, getLocalTestUrl }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const { pageloadTraceContext, pageloadSampleRand } = await bugtrackTest.step('Initial pageload', async () => {
      const pageloadRequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
      await page.goto(url);

      const res = eventAndTraceHeaderRequestParser(await pageloadRequestPromise);
      const pageloadSampleRand = Number(res[1]?.sample_rand);

      expect(pageloadSampleRand).toBeGreaterThanOrEqual(0);

      const pageloadTraceContext = res[0].contexts?.trace;

      expect(pageloadTraceContext?.data?.[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]).toBe(1);

      return { pageloadTraceContext: pageloadTraceContext, pageloadSampleRand };
    });

    await bugtrackTest.step('Make fetch request', async () => {
      const fetchTracePromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'custom');
      const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');

      await page.locator('#btn2').click();

      const { baggage, bugtrackTrace } = await tracingHeadersPromise;

      const [fetchTraceEvent, fetchTraceTraceHeader] = eventAndTraceHeaderRequestParser(await fetchTracePromise);

      const fetchTraceSampleRand = Number(fetchTraceTraceHeader?.sample_rand);
      const fetchTraceTraceContext = fetchTraceEvent.contexts?.trace;
      const httpClientSpan = fetchTraceEvent.spans?.find(span => span.op === 'http.client');

      expect(fetchTraceSampleRand).toEqual(pageloadSampleRand);

      expect(fetchTraceTraceContext?.data?.[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]).toEqual(
        pageloadTraceContext?.data?.[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE],
      );
      expect(fetchTraceTraceContext?.trace_id).not.toEqual(pageloadTraceContext?.trace_id);

      expect(bugtrackTrace).toBeDefined();
      expect(baggage).toBeDefined();

      expect(extractTraceparentData(bugtrackTrace)).toEqual({
        traceId: fetchTraceTraceContext?.trace_id,
        parentSpanId: httpClientSpan?.span_id,
        parentSampled: true,
      });

      expect(parseBaggageHeader(baggage)).toEqual({
        'bugtrack-environment': 'production',
        'bugtrack-public_key': 'public',
        'bugtrack-sample_rand': `${pageloadSampleRand}`,
        'bugtrack-sample_rate': '1',
        'bugtrack-sampled': 'true',
        'bugtrack-trace_id': fetchTraceTraceContext?.trace_id,
        'bugtrack-transaction': 'custom root span 2',
      });
    });
  });
});
