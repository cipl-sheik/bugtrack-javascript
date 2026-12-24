import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests } from '../../../../utils/helpers';

bugtrackTest('should create errors with stack traces for failing fetch calls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const envelopes = await getMultipleBugTrackEnvelopeRequests<Event>(page, 1, {
    url,
    envelopeType: 'event',
    timeout: 10_000,
  });
  const errorEvent = envelopes.find(event => !event.type)!;
  expect(errorEvent?.exception?.values?.[0].stacktrace?.frames?.length).toBeGreaterThan(0);
});
