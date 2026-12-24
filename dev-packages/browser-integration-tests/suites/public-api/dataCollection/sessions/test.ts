import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('sets attrs.ip_address user to {{auto}} on sessions by default', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const session = await getFirstBugTrackEnvelopeRequest(page, url);
  expect((session as any).attrs.ip_address).toBe('{{auto}}');
});
