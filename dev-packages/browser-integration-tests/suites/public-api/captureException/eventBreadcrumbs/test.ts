import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests } from '../../../../utils/helpers';

bugtrackTest(
  'should capture recorded transactions as breadcrumbs for the following event sent',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const events = await getMultipleBugTrackEnvelopeRequests<Event>(page, 2, { url });

    const errorEvent = events.find(event => event.exception?.values?.[0].value === 'test_simple_breadcrumb_error')!;

    expect(errorEvent.breadcrumbs).toHaveLength(1);
    expect(errorEvent.breadcrumbs?.[0]).toMatchObject({
      category: 'bugtrack.event',
      event_id: expect.any(String),
      level: expect.any(String),
    });
  },
);
