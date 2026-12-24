import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../utils/helpers';
import { waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'should only include transaction name if source is better than an unparameterized URL',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, traceHeader] = await waitForStreamedSpanAndTraceHeaderOnUrl(page, url);

    expect(traceHeader).toBeDefined();
    expect(traceHeader).toEqual({
      environment: 'production',
      sample_rate: '1',
      transaction: 'Pageload',
      trace_id: expect.stringMatching(/[a-f\d]{32}/),
      public_key: 'public',
      sampled: 'true',
      sample_rand: expect.any(String),
    });
  },
);
