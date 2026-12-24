import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('beforeSendSpan applies changes to streamed span', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'pageload');

  await page.goto(url);

  const pageloadSpan = await pageloadSpanPromise;

  expect(pageloadSpan.name).toBe('customPageloadSpanName');
  expect(pageloadSpan.links).toEqual([
    {
      context: {
        traceId: '123',
        spanId: '456',
      },
      attributes: {
        [BUGTRACK_LINK_TYPE]: { type: 'string', value: 'custom_link' },
      },
    },
  ]);
  expect(pageloadSpan.attributes['bugtrack.custom_attribute']).toEqual({
    type: 'string',
    value: 'customAttributeValue',
  });
  // we allow overriding any kinds of fields on the span, so we have to expect invalid values
  expect(pageloadSpan.status).toBe('something');
});
