import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest(
  'should add an empty breadcrumb initialized with a timestamp, when no argument is given',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    expect(eventData.breadcrumbs).toHaveLength(1);
    expect(eventData.breadcrumbs?.[0]).toMatchObject({
      timestamp: expect.any(Number),
    });

    expect(eventData.message).toBe('test_undefined_arg');
  },
);
