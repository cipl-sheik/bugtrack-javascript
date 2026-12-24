import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import type { EventAndTraceHeader } from '../../../../utils/helpers';
import {
  eventAndTraceHeaderRequestParser,
  getFirstBugTrackEnvelopeRequest,
  getMultipleBugTrackEnvelopeRequests,
  shouldSkipTracingTest,
} from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('creates a new trace and sample_rand on each navigation', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await getFirstBugTrackEnvelopeRequest(page, url);

  const [navigation1Event, navigation1TraceHeader] = await getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
    page,
    `${url}#foo`,
    eventAndTraceHeaderRequestParser,
  );
  const [navigation2Event, navigation2TraceHeader] = await getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
    page,
    `${url}#bar`,
    eventAndTraceHeaderRequestParser,
  );

  const navigation1TraceContext = navigation1Event.contexts?.trace;
  const navigation2TraceContext = navigation2Event.contexts?.trace;

  expect(navigation1Event.type).toEqual('transaction');
  expect(navigation2Event.type).toEqual('transaction');

  expect(navigation1TraceContext).toMatchObject({
    op: 'navigation',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(navigation1TraceContext).not.toHaveProperty('parent_span_id');

  expect(navigation1TraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigation1TraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  expect(navigation2TraceContext).toMatchObject({
    op: 'navigation',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(navigation2TraceContext).not.toHaveProperty('parent_span_id');

  expect(navigation2TraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigation2TraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  expect(navigation1TraceContext?.trace_id).not.toEqual(navigation2TraceContext?.trace_id);
  expect(navigation1TraceHeader?.sample_rand).not.toEqual(navigation2TraceHeader?.sample_rand);
});

bugtrackTest('error after navigation has navigation traceId', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  // ensure pageload transaction is finished
  await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  const [navigationEvent, navigationTraceHeader] = await getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
    page,
    `${url}#foo`,
    eventAndTraceHeaderRequestParser,
  );
  const navigationTraceContext = navigationEvent.contexts?.trace;

  expect(navigationEvent.type).toEqual('transaction');

  expect(navigationTraceContext).toMatchObject({
    op: 'navigation',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

  expect(navigationTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigationTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  const errorEventPromise = getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
    page,
    undefined,
    eventAndTraceHeaderRequestParser,
  );
  await page.locator('#errorBtn').click();
  const [errorEvent, errorTraceHeader] = await errorEventPromise;

  expect(errorEvent.type).toEqual(undefined);

  const errorTraceContext = errorEvent.contexts?.trace;
  expect(errorTraceContext).toEqual({
    trace_id: navigationTraceContext?.trace_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(errorTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigationTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });
});

bugtrackTest('error during navigation has new navigation traceId', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  // ensure pageload transaction is finished
  await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  const envelopeRequestsPromise = getMultipleBugTrackEnvelopeRequests<EventAndTraceHeader>(
    page,
    2,
    undefined,
    eventAndTraceHeaderRequestParser,
  );

  await page.goto(`${url}#foo`);
  await page.locator('#errorBtn').click();
  const envelopes = await envelopeRequestsPromise;

  const [navigationEvent, navigationTraceHeader] = envelopes.find(envelope => envelope[0].type === 'transaction')!;
  const [errorEvent, errorTraceHeader] = envelopes.find(envelope => !envelope[0].type)!;

  expect(navigationEvent.type).toEqual('transaction');
  expect(errorEvent.type).toEqual(undefined);

  const navigationTraceContext = navigationEvent?.contexts?.trace;
  expect(navigationTraceContext).toMatchObject({
    op: 'navigation',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

  expect(navigationTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigationTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  const errorTraceContext = errorEvent?.contexts?.trace;
  expect(errorTraceContext).toEqual({
    trace_id: navigationTraceContext?.trace_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });

  expect(errorTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: navigationTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });
});

bugtrackTest(
  'outgoing fetch request during navigation has navigation traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('http://bugtrack-test-site.example/**', route => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    // ensure pageload transaction is finished
    await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    const navigationEventPromise = getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
      page,
      undefined,
      eventAndTraceHeaderRequestParser,
    );
    const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.goto(`${url}#foo`);
    await page.locator('#fetchBtn').click();
    const [[navigationEvent, navigationTraceHeader], request] = await Promise.all([
      navigationEventPromise,
      requestPromise,
    ]);

    const navigationTraceContext = navigationEvent.contexts?.trace;

    expect(navigationEvent.type).toEqual('transaction');
    expect(navigationTraceContext).toMatchObject({
      op: 'navigation',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

    expect(navigationTraceHeader).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: navigationTraceContext?.trace_id,
      sample_rand: expect.any(String),
    });

    const headers = request.headers();

    // sampling decision is propagated from active span sampling decision
    const navigationTraceId = navigationTraceContext?.trace_id;
    expect(headers['bugtrack-trace']).toMatch(new RegExp(`^${navigationTraceId}-[0-9a-f]{16}-1$`));
    expect(headers['baggage']).toEqual(
      `bugtrack-environment=production,bugtrack-public_key=public,bugtrack-trace_id=${navigationTraceId},bugtrack-sampled=true,bugtrack-sample_rand=${navigationTraceHeader?.sample_rand},bugtrack-sample_rate=1`,
    );
  },
);

bugtrackTest(
  'outgoing XHR request during navigation has navigation traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('http://bugtrack-test-site.example/**', route => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    // ensure navigation transaction is finished
    await getFirstBugTrackEnvelopeRequest(page, url);

    const navigationEventPromise = getFirstBugTrackEnvelopeRequest<EventAndTraceHeader>(
      page,
      undefined,
      eventAndTraceHeaderRequestParser,
    );
    const requestPromise = page.waitForRequest('http://bugtrack-test-site.example/*');
    await page.goto(`${url}#foo`);
    await page.locator('#xhrBtn').click();
    const [[navigationEvent, navigationTraceHeader], request] = await Promise.all([
      navigationEventPromise,
      requestPromise,
    ]);

    const navigationTraceContext = navigationEvent.contexts?.trace;

    expect(navigationEvent.type).toEqual('transaction');
    expect(navigationTraceContext).toMatchObject({
      op: 'navigation',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

    expect(navigationTraceHeader).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: navigationTraceContext?.trace_id,
      sample_rand: expect.any(String),
    });

    const headers = request.headers();

    // sampling decision is propagated from active span sampling decision
    const navigationTraceId = navigationTraceContext?.trace_id;
    expect(headers['bugtrack-trace']).toMatch(new RegExp(`^${navigationTraceId}-[0-9a-f]{16}-1$`));
    expect(headers['baggage']).toEqual(
      `bugtrack-environment=production,bugtrack-public_key=public,bugtrack-trace_id=${navigationTraceId},bugtrack-sampled=true,bugtrack-sample_rand=${navigationTraceHeader?.sample_rand},bugtrack-sample_rate=1`,
    );
  },
);

bugtrackTest(
  'user feedback event after navigation has navigation traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname, handleLazyLoadedFeedback: true });

    // ensure pageload transaction is finished
    await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    const navigationEvent = await getFirstBugTrackEnvelopeRequest<Event>(page, `${url}#foo`);

    const navigationTraceContext = navigationEvent.contexts?.trace;
    expect(navigationTraceContext).toMatchObject({
      op: 'navigation',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

    const feedbackEventsPromise = getMultipleBugTrackEnvelopeRequests<Event>(page, 1, { envelopeType: 'feedback' });

    await page.getByText('Report a Bug').click();
    expect(await page.locator(':visible:text-is("Report a Bug")').count()).toEqual(1);
    await page.locator('[name="name"]').fill('Jane Doe');
    await page.locator('[name="email"]').fill('janedoe@example.org');
    await page.locator('[name="message"]').fill('my example feedback');
    await page.locator('[data-bugtrack-feedback] .btn--primary').click();

    const [feedbackEvent] = await feedbackEventsPromise;

    expect(feedbackEvent.type).toEqual('feedback');

    const feedbackTraceContext = feedbackEvent.contexts?.trace;

    expect(feedbackTraceContext).toMatchObject({
      trace_id: navigationTraceContext?.trace_id,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
  },
);
