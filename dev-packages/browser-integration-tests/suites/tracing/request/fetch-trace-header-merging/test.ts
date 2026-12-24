import type { Page, Request } from '@playwright/test';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

async function assertRequests({
  page,
  buttonSelector,
  requestMatcher,
}: {
  page: Page;
  buttonSelector: string;
  requestMatcher: string;
}) {
  const requests = await new Promise<Request[]>(resolve => {
    const requests: Request[] = [];
    page
      .route(requestMatcher, (route, request) => {
        requests.push(request);
        if (requests.length === 2) {
          resolve(requests);
        }

        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({}),
        });
      })
      .then(() => {
        page.click(buttonSelector);
      });
  });

  expect(requests).toHaveLength(2);

  requests.forEach(request => {
    const headers = request.headers();

    // No merged bugtrack trace headers
    expect(headers['bugtrack-trace']).not.toContain(',');
    expect(headers['bugtrack-trace']).toBe('12312012123120121231201212312012-1121201211212012-1');

    // No multiple baggage entries
    expect(headers['baggage']).toBe('bugtrack-release=4.2.0');
  });
}

bugtrackTest(
  'Ensure the SDK does not infinitely append tracing headers to outgoing requests',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    await bugtrackTest.step('fetch with POJO', () =>
      assertRequests({
        page,
        buttonSelector: '#fetchPojo',
        requestMatcher: 'http://bugtrack-test-site.example/fetch-pojo',
      }),
    );

    await bugtrackTest.step('fetch with array', () =>
      assertRequests({
        page,
        buttonSelector: '#fetchArray',
        requestMatcher: 'http://bugtrack-test-site.example/fetch-array',
      }),
    );

    await bugtrackTest.step('fetch with Headers instance', () =>
      assertRequests({
        page,
        buttonSelector: '#fetchHeaders',
        requestMatcher: 'http://bugtrack-test-site.example/fetch-headers',
      }),
    );
  },
);
