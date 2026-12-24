import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest } from '../../../../../utils/helpers';

bugtrackTest(
  'should capture request and response headers from XHR when using dataCollection options',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('**/foo', route => {
      return route.fulfill({
        status: 500,
        body: JSON.stringify({
          error: {
            message: 'Internal Server Error',
          },
        }),
        headers: {
          'Content-Type': 'text/html',
        },
      });
    });

    const req = await Promise.all([waitForErrorRequest(page), page.goto(url)]).then(([r]) => r);
    const eventData = envelopeRequestParser<Event>(req);

    expect(eventData.exception?.values).toHaveLength(1);

    expect(eventData).toMatchObject({
      message: 'HTTP Client Error with status code: 500',
      request: {
        url: 'http://bugtrack-test.io/foo',
        method: 'GET',
        headers: {
          accept: 'application/json',
          cache: 'no-cache',
          'content-type': 'application/json',
        },
      },
      contexts: {
        response: {
          status_code: 500,
          headers: {
            'content-type': 'text/html',
          },
        },
      },
    });
  },
);
