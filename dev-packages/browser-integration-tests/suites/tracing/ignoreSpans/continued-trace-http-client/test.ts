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
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'ignoring an outgoing HTTP span preserves the positive sampling decision of a continued trace',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const clientReportPromise = waitForClientReportRequest(page);
    const tracingHeadersPromise = waitForTracingHeadersOnUrl(page, 'http://bugtrack-test-external.io');
    const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

    await page.goto(url);

    const [{ baggage, bugtrackTrace }, pageloadSpan] = await Promise.all([tracingHeadersPromise, pageloadSpanPromise]);
    expect(pageloadSpan.is_segment).toBe(true);
    expect(pageloadSpan.trace_id).toBe('12345678901234567890123456789012');
    expect(bugtrackTrace).toBe(`12345678901234567890123456789012-${pageloadSpan.span_id}-1`);
    expect(baggage).toEqual(
      'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
    );

    await hidePage(page);
    const clientReport = envelopeRequestParser<ClientReport>(await clientReportPromise);
    expect(clientReport.discarded_events).toEqual([{ category: 'span', quantity: 1, reason: 'ignored' }]);
  },
);
