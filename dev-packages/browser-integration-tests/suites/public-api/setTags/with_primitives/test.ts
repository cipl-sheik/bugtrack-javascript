import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should set primitive tags', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('primitive_tags');
  expect(eventData.tags).toMatchObject({
    tag_1: 'foo',
    tag_2: 3.141592653589793,
    tag_3: false,
    tag_4: null,
    tag_6: -1,
  });
});
