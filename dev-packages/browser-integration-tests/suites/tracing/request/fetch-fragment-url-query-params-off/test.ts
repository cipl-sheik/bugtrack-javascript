import { HTTP_CLIENT } from '@bugtrack/conventions/op';
import { URL_FRAGMENT, URL_FULL, URL_QUERY } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'drops the URL fragment of fetch request spans when urlQueryParams is off',
  async ({ getLocalTestUrl, page }) => {
    await page.route('http://bugtrack-test-site.example/*', route => route.fulfill({ body: 'ok' }));

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
    await page.locator('#btnFragment').click();
    const requestSpan = await requestPromise;

    expect(requestSpan.attributes).toMatchObject({
      [URL_FULL]: { type: 'string', value: 'http://bugtrack-test-site.example/callback' },
    });
    expect(requestSpan.attributes).not.toHaveProperty([URL_QUERY]);
    expect(requestSpan.attributes).not.toHaveProperty([URL_FRAGMENT]);
  },
);
