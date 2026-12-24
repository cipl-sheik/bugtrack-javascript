import { BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/browser';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpanAndTraceHeaderOnUrl } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'sets the source to custom when updating the span name with BugTrack.updateSpanName',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const spans = collectStreamedSpans(page);
    const [pageloadSpan] = await waitForStreamedSpanAndTraceHeaderOnUrl(
      page,
      url,
      span => getSpanOp(span) === 'pageload',
    );
    await page.evaluate(() => (window as any).BugTrack.flush());

    const attributes = pageloadSpan.attributes;

    expect(attributes).toBeDefined();

    expect(pageloadSpan.attributes).toMatchObject({
      [BUGTRACK_ORIGIN]: { type: 'string', value: 'auto.pageload.browser' },
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: { type: 'integer', value: 1 },
      [BUGTRACK_SEGMENT_NAME_SOURCE]: { type: 'string', value: 'custom' },
      [BUGTRACK_OP]: { type: 'string', value: 'pageload' },
    });

    expect(attributes[SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME]).toBeUndefined();

    expect(pageloadSpan.name).toBe('new name');

    expect(getSpanOp(pageloadSpan)).toBe('pageload');
    expect(spans.filter(span => !span.is_segment).length).toBeGreaterThan(0);
    expect(pageloadSpan.attributes[BUGTRACK_SEGMENT_NAME_SOURCE]?.value).toEqual('custom');
  },
);
