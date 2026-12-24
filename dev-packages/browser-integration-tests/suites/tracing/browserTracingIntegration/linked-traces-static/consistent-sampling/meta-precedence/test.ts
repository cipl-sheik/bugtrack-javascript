import { expect } from '@playwright/test';
import type { ClientReport } from '@bugtrack/core';
import { extractTraceparentData, parseBaggageHeader } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../../utils/fixtures';
import {
  envelopeRequestParser,
  eventAndTraceHeaderRequestParser,
  hidePage,
  shouldSkipTracingTest,
  waitForClientReportRequest,
  waitForTracingHeadersOnUrl,
  waitForTransactionRequest,
} from '../../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

const metaTagSampleRand = 0.9;
const metaTagSampleRate = 0.2;
const metaTagTraceIdIndex = '12345678901234567890123456789012';
const metaTagTraceIdPage1 = 'a2345678901234567890123456789012';

bugtrackTest.describe('When `consistentTraceSampling` is `true` and page contains <meta> tags', () => {
  bugtrackTest(
    'meta tag decision has precedence over sampling decision from previous trace in session storage',
    async ({ getLocalTestUrl, page }) => {
      const url = await getLocalTestUrl({ testDir: __dirname });

      const clientReportPromise = waitForClientReportRequest(page);

      await bugtrackTest.step('Initial pageload', async () => {
        // negative sampling decision -> no pageload txn
        await page.goto(url);
      });

      await bugtrackTest.step('Make fetch request', async () => {
        // The fetch requests starts a new trace on purpose. So we only want the
        // sampling decision and rand to be the same as from the meta tag but not the trace id or DSC
        const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');

        await page.locator('#btn2').click();

        const { baggage, bugtrackTrace } = await tracingHeadersPromise;

        expect(bugtrackTrace).toBeDefined();
        expect(baggage).toBeDefined();

        expect(extractTraceparentData(bugtrackTrace)).toEqual({
          traceId: expect.not.stringContaining(metaTagTraceIdIndex),
          parentSpanId: expect.stringMatching(/^[\da-f]{16}$/),
          parentSampled: false,
        });

        expect(parseBaggageHeader(baggage)).toEqual({
          'bugtrack-environment': 'production',
          'bugtrack-public_key': 'public',
          'bugtrack-sample_rand': `${metaTagSampleRand}`,
          'bugtrack-sample_rate': `${metaTagSampleRate}`,
          'bugtrack-sampled': 'false',
          'bugtrack-trace_id': expect.not.stringContaining(metaTagTraceIdIndex),
          'bugtrack-transaction': 'custom root span 2',
        });
      });

      await bugtrackTest.step('Client report', async () => {
        await hidePage(page);

        const clientReport = envelopeRequestParser<ClientReport>(await clientReportPromise);
        expect(clientReport).toEqual({
          timestamp: expect.any(Number),
          discarded_events: [
            {
              category: 'transaction',
              quantity: 2,
              reason: 'sample_rate',
            },
            {
              category: 'span',
              quantity: expect.any(Number),
              reason: 'sample_rate',
            },
          ],
        });
      });

      await bugtrackTest.step('Navigate to another page with meta tags', async () => {
        const page1Pageload = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
        await page.locator('a').click();

        const [pageloadEvent, pageloadTraceHeader] = eventAndTraceHeaderRequestParser(await page1Pageload);
        const pageloadTraceContext = pageloadEvent.contexts?.trace;

        expect(Number(pageloadTraceHeader?.sample_rand)).toBe(0.12);
        expect(Number(pageloadTraceHeader?.sample_rate)).toBe(0.2);
        expect(pageloadTraceContext?.trace_id).toEqual(metaTagTraceIdPage1);
      });

      await bugtrackTest.step('Navigate to another page without meta tags', async () => {
        const page2Pageload = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
        await page.locator('a').click();

        const [pageloadEvent, pageloadTraceHeader] = eventAndTraceHeaderRequestParser(await page2Pageload);
        const pageloadTraceContext = pageloadEvent.contexts?.trace;

        expect(Number(pageloadTraceHeader?.sample_rand)).toBe(0.12);
        expect(Number(pageloadTraceHeader?.sample_rate)).toBe(0.2);
        expect(pageloadTraceContext?.trace_id).not.toEqual(metaTagTraceIdPage1);
        expect(pageloadTraceContext?.trace_id).not.toEqual(metaTagTraceIdIndex);
      });
    },
  );
});
