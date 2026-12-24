import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should normalize non-serializable extra', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('non_serializable');
  expect(eventData.extra).toMatchObject({});
});
