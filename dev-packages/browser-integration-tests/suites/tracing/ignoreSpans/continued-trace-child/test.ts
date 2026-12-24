import { expect } from '@playwright/test';
import type { ClientReport } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import {
  envelopeRequestParser,
  hidePage,
  shouldSkipTracingTest,
  waitForClientReportRequest,
  waitForTracingHeadersOnUrl,
} from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpans } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'ignoring a child span preserves the positive sampling decision of a continued trace when propagating it',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const clientReportPromise = waitForClientReportRequest(page);
    const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');
    const spansPromise = waitForStreamedSpans(
      page,
      spans =>
        spans.some(span => getSpanOp(span) === 'pageload') && spans.some(span => getSpanOp(span) === 'http.client'),
    );

    await page.goto(url);

    const [{ baggage, bugtrackTrace }, spans] = await Promise.all([tracingHeadersPromise, spansPromise]);
    const pageloadSpan = spans.find(span => getSpanOp(span) === 'pageload');
    const httpClientSpan = spans.find(span => getSpanOp(span) === 'http.client');

    expect(pageloadSpan?.is_segment).toBe(true);
    expect(pageloadSpan?.trace_id).toBe('12345678901234567890123456789012');
    expect(httpClientSpan?.parent_span_id).toBe(pageloadSpan?.span_id);
    expect(bugtrackTrace).toBe(`${pageloadSpan?.trace_id}-${httpClientSpan?.span_id}-1`);
    expect(baggage).toEqual(
      'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
    );

    await hidePage(page);
    const clientReport = envelopeRequestParser<ClientReport>(await clientReportPromise);
    expect(clientReport.discarded_events).toEqual([{ category: 'span', quantity: 1, reason: 'ignored' }]);
  },
);
