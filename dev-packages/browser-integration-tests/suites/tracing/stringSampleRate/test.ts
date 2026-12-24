import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/core';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../utils/helpers';
import { waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('parses a string sample rate', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const [span] = await waitForStreamedSpanAndTraceHeaderOnUrl(page, url);

  expect(span.attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]).toEqual({ type: 'integer', value: 1 });
});
