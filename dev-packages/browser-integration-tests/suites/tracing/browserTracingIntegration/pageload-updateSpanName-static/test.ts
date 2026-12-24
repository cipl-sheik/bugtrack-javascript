import { BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE } from '@bugtrack/browser';
import { type Event, SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'sets the source to custom when updating the transaction name with BugTrack.updateSpanName',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    const traceContextData = eventData.contexts?.trace?.data;

    expect(traceContextData).toBeDefined();

    expect(traceContextData).toMatchObject({
      [BUGTRACK_ORIGIN]: 'auto.pageload.browser',
      [SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE]: 1,
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'custom',
      [BUGTRACK_OP]: 'pageload',
    });

    expect(traceContextData![SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME]).toBeUndefined();

    expect(eventData.transaction).toBe('new name');

    expect(eventData.contexts?.trace?.op).toBe('pageload');
    expect(eventData.spans?.length).toBeGreaterThan(0);
    expect(eventData.transaction_info?.source).toEqual('custom');
  },
);
