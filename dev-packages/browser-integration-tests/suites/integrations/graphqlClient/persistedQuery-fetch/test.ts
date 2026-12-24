import { expect } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('should update spans for GraphQL persisted query fetch requests', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('**/graphql', route => {
    return route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: {
          user: {
            id: '123',
            name: 'Test User',
          },
        },
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    });
  });

  const rootSpanPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === 'pageload');
  const requestSpanPromise = waitForStreamedSpan(page, span => getSpanOp(span) === 'http.client');
  await page.goto(url);
  const [rootSpan, requestSpan] = await Promise.all([rootSpanPromise, requestSpanPromise]);

  expect(requestSpan).toMatchObject({
    name: 'POST bugtrack-test.io',
    parent_span_id: rootSpan.span_id,
    span_id: expect.any(String),
    start_timestamp: expect.any(Number),
    end_timestamp: expect.any(Number),
    trace_id: rootSpan.trace_id,
    status: 'ok',
    attributes: expect.objectContaining({
      type: { type: 'string', value: 'fetch' },
      'http.request.method': { type: 'string', value: 'POST' },
      'url.full': { type: 'string', value: 'http://bugtrack-test.io/graphql' },
      'server.address': { type: 'string', value: 'bugtrack-test.io' },
      'bugtrack.op': { type: 'string', value: 'http.client' },
      'bugtrack.origin': { type: 'string', value: 'auto.http.browser' },
      'graphql.persisted_query.hash.sha256': {
        type: 'string',
        value: 'ecf4edb46db40b5132295c0291d62fb65d6759a9eedfa4d5d612dd5ec54a6b38',
      },
      'graphql.persisted_query.version': { type: 'integer', value: 1 },
    }),
  });
});

bugtrackTest(
  'should update breadcrumbs for GraphQL persisted query fetch requests',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('**/graphql', route => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            user: {
              id: '123',
              name: 'Test User',
            },
          },
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    });

    const rootSpanPromise = waitForStreamedSpan(page, span => span.is_segment && getSpanOp(span) === 'pageload');
    await page.goto(url);
    await rootSpanPromise;
    const eventPromise = waitForErrorRequest(
      page,
      event => event.exception?.values?.[0]?.value === 'GraphQL breadcrumb test error',
    );
    await page.evaluate(() => (window as any).BugTrack.captureException(new Error('GraphQL breadcrumb test error')));
    const eventData = envelopeRequestParser(await eventPromise);

    expect(eventData?.breadcrumbs?.length).toBe(1);

    expect(eventData.breadcrumbs![0]).toEqual({
      timestamp: expect.any(Number),
      category: 'fetch',
      type: 'http',
      data: {
        method: 'POST',
        status_code: 200,
        url: 'http://bugtrack-test.io/graphql',
        __span: expect.any(String),
        'graphql.operation': 'persisted GetUser',
        'graphql.persisted_query.hash.sha256': 'ecf4edb46db40b5132295c0291d62fb65d6759a9eedfa4d5d612dd5ec54a6b38',
        'graphql.persisted_query.version': 1,
      },
    });
  },
);
