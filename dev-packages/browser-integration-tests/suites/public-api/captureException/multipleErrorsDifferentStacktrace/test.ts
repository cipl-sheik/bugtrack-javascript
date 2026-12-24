import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests } from '../../../../utils/helpers';

bugtrackTest('should not reject back-to-back errors with different stack traces', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getMultipleBugTrackEnvelopeRequests<Event>(page, 3, { url });

  // NOTE: regex because exact error message differs per-browser
  expect(eventData[0].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[0].exception?.values?.[0].type).toMatch('ReferenceError');
  expect(eventData[1].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[1].exception?.values?.[0].type).toMatch('ReferenceError');
  expect(eventData[2].exception?.values?.[0].value).toMatch(/baz/);
  expect(eventData[2].exception?.values?.[0].type).toMatch('ReferenceError');
});
