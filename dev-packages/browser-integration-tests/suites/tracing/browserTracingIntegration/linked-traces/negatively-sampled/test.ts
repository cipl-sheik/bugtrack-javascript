import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';

import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('includes a span link to a previously negatively sampled span', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await bugtrackTest.step('Initial pageload', async () => {
    // No span envelope expected here because this pageload span is sampled negatively!
    await page.goto(url);
  });

  await bugtrackTest.step('Navigation', async () => {
    const navigationSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'navigation');
    await page.goto(`${url}#foo`);
    const navigationSpan = await navigationSpanPromise;

    expect(getSpanOp(navigationSpan)).toBe('navigation');
    expect(navigationSpan.links).toEqual([
      {
        trace_id: expect.stringMatching(/[a-f\d]{32}/),
        span_id: expect.stringMatching(/[a-f\d]{16}/),
        sampled: false,
        attributes: {
          [BUGTRACK_LINK_TYPE]: {
            type: 'string',
            value: 'previous_trace',
          },
        },
      },
    ]);

    expect(navigationSpan.attributes['bugtrack.previous_trace']).toEqual({
      type: 'string',
      value: expect.stringMatching(/[a-f\d]{32}-[a-f\d]{16}-0/),
    });

    expect(navigationSpan.trace_id).not.toEqual(navigationSpan.links![0].trace_id);
  });
});
