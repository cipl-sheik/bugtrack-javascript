import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('tracesSampler can sample based on the `bugtrack.op` attribute', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  // The sampler drops `other.op` and keeps `custom.op`, so the only transaction
  // that arrives is the one whose op the sampler saw in the attributes.
  const [span] = await waitForStreamedSpanAndTraceHeaderOnUrl(page, url);

  expect(span.is_segment).toBe(true);
  expect(span.name).toBe('span-with-sampled-op');
  expect(getSpanOp(span)).toBe('custom.op');
});
