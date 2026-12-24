import { expect } from '@playwright/test';
import type { FeedbackEvent } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should capture simple user feedback', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<FeedbackEvent>(page, url);

  expect(eventData.contexts).toMatchObject(
    expect.objectContaining({
      feedback: {
        contact_email: 'test_email',
        message: 'test_comments',
        name: 'test_name',
      },
    }),
  );
});
