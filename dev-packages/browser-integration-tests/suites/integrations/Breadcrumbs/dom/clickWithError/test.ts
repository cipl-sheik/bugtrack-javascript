import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../../utils/helpers';

// see: https://github.com/bugtrack/bugtrack-javascript/issues/768
bugtrackTest(
  'should record breadcrumb if accessing the target property of an event throws an exception',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const promise = getFirstBugTrackEnvelopeRequest<Event>(page);

    await page.locator('#input1').pressSequentially('test', { delay: 1 });

    await page.evaluate('BugTrack.captureException("test exception")');

    const eventData = await promise;

    expect(eventData.breadcrumbs).toHaveLength(1);
    expect(eventData.breadcrumbs).toEqual([
      {
        category: 'ui.input',
        message: 'body > input#input1[type="text"]',
        timestamp: expect.any(Number),
      },
    ]);
  },
);
