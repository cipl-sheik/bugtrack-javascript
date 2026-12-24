import { expect } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

// Duplicate from subject.js
const query = `query Test{
  people {
    name
    pet
  }
}`;

bugtrackTest('should update spans for GraphQL fetch requests', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('**/foo', route => {
    return route.fulfill({
      status: 200,
      body: JSON.stringify({
        people: [
          { name: 'Amy', pet: 'dog' },
          { name: 'Jay', pet: 'cat' },
        ],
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
      'url.full': { type: 'string', value: 'http://bugtrack-test.io/foo' },
      'server.address': { type: 'string', value: 'bugtrack-test.io' },
      'bugtrack.op': { type: 'string', value: 'http.client' },
      'bugtrack.origin': { type: 'string', value: 'auto.http.browser' },
      'graphql.document': { type: 'string', value: query },
    }),
  });
});

bugtrackTest('should update breadcrumbs for GraphQL fetch requests', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('**/foo', route => {
    return route.fulfill({
      status: 200,
      body: JSON.stringify({
        people: [
          { name: 'Amy', pet: 'dog' },
          { name: 'Jay', pet: 'cat' },
        ],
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
      url: 'http://bugtrack-test.io/foo',
      __span: expect.any(String),
      'graphql.document': query,
      'graphql.operation': 'query Test',
    },
  });
});
