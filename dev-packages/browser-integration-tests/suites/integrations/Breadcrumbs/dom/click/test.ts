import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../../utils/helpers';

bugtrackTest('captures Breadcrumb for clicks & debounces them for a second', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const promise = getFirstBugTrackEnvelopeRequest<Event>(page);

  await page.goto(url);

  await page.locator('#button1').click();

  // not debounced because other target
  await page.locator('#button2').click();
  // This should be debounced
  await page.locator('#button2').click();

  // Wait a second for the debounce to finish
  await page.waitForTimeout(1000);
  await page.locator('#button2').click();

  const [eventData] = await Promise.all([promise, page.evaluate('BugTrack.captureException("test exception")')]);

  expect(eventData.exception?.values).toHaveLength(1);

  expect(eventData.breadcrumbs).toEqual([
    {
      timestamp: expect.any(Number),
      category: 'ui.click',
      message: 'body > button#button1[type="button"]',
    },
    {
      timestamp: expect.any(Number),
      category: 'ui.click',
      message: 'body > button#button2[type="button"]',
    },
    {
      timestamp: expect.any(Number),
      category: 'ui.click',
      message: 'body > button#button2[type="button"]',
    },
  ]);
});

bugtrackTest(
  'uses the annotated component name in the breadcrumb messages and adds it to the data object',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const promise = getFirstBugTrackEnvelopeRequest<Event>(page);

    await page.goto(url);
    await page.locator('#annotated-button').click();
    await page.locator('#annotated-button-2').click();

    const [eventData] = await Promise.all([promise, page.evaluate('BugTrack.captureException("test exception")')]);

    expect(eventData.breadcrumbs).toEqual([
      {
        timestamp: expect.any(Number),
        category: 'ui.click',
        message: 'body > AnnotatedButton',
        data: { 'ui.component_name': 'AnnotatedButton' },
      },
      {
        timestamp: expect.any(Number),
        category: 'ui.click',
        message: 'body > StyledButton',
        data: { 'ui.component_name': 'StyledButton' },
      },
    ]);
  },
);
