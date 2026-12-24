import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests } from '../../../../utils/helpers';

bugtrackTest('should unset user', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getMultipleBugTrackEnvelopeRequests<Event>(page, 3, { url });

  expect(eventData[0].message).toBe('no_user');

  // because user info is collected by default
  expect(eventData[0].sdk?.settings?.infer_ip).toBe('auto');

  expect(eventData[1].message).toBe('user');
  expect(eventData[1].user).toEqual({
    id: 'foo',
    ip_address: 'bar',
    other_key: 'baz',
  });

  expect(eventData[2].message).toBe('unset_user');

  // because user info is collected by default
  expect(eventData[2].sdk?.settings?.infer_ip).toBe('auto');
});
