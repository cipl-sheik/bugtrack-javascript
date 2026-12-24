import { expect } from '@playwright/test';
import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest("navigation spans link back to previous trace's root span", async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadTraceContext = await bugtrackTest.step('Initial pageload', async () => {
    const pageloadRequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
    await page.goto(url);
    const pageloadRequest = envelopeRequestParser(await pageloadRequestPromise);
    return pageloadRequest.contexts?.trace;
  });

  const navigation1TraceContext = await bugtrackTest.step('First navigation', async () => {
    const navigation1RequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'navigation');
    await page.goto(`${url}#foo`);
    const navigation1Request = envelopeRequestParser(await navigation1RequestPromise);
    return navigation1Request.contexts?.trace;
  });

  const navigation2TraceContext = await bugtrackTest.step('Second navigation', async () => {
    const navigation2RequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'navigation');
    await page.goto(`${url}#bar`);
    const navigation2Request = envelopeRequestParser(await navigation2RequestPromise);
    return navigation2Request.contexts?.trace;
  });

  const pageloadTraceId = pageloadTraceContext?.trace_id;
  const navigation1TraceId = navigation1TraceContext?.trace_id;
  const navigation2TraceId = navigation2TraceContext?.trace_id;

  expect(pageloadTraceContext?.links).toBeUndefined();

  expect(navigation1TraceContext?.links).toEqual([
    {
      trace_id: pageloadTraceId,
      span_id: pageloadTraceContext?.span_id,
      sampled: true,
      attributes: {
        [BUGTRACK_LINK_TYPE]: 'previous_trace',
      },
    },
  ]);

  expect(navigation1TraceContext?.data).toMatchObject({
    'bugtrack.previous_trace': `${pageloadTraceId}-${pageloadTraceContext?.span_id}-1`,
  });

  expect(navigation2TraceContext?.links).toEqual([
    {
      trace_id: navigation1TraceId,
      span_id: navigation1TraceContext?.span_id,
      sampled: true,
      attributes: {
        [BUGTRACK_LINK_TYPE]: 'previous_trace',
      },
    },
  ]);

  expect(navigation2TraceContext?.data).toMatchObject({
    'bugtrack.previous_trace': `${navigation1TraceId}-${navigation1TraceContext?.span_id}-1`,
  });

  expect(pageloadTraceId).not.toEqual(navigation1TraceId);
  expect(navigation1TraceId).not.toEqual(navigation2TraceId);
  expect(pageloadTraceId).not.toEqual(navigation2TraceId);
});

bugtrackTest("doesn't link between hard page reloads by default", async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await bugtrackTest.step('First pageload', async () => {
    const pageloadRequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
    await page.goto(url);
    const pageload1Event = envelopeRequestParser(await pageloadRequestPromise);

    expect(pageload1Event.contexts?.trace).toBeDefined();
    expect(pageload1Event.contexts?.trace?.links).toBeUndefined();
  });

  await bugtrackTest.step('Second pageload', async () => {
    const pageload2RequestPromise = waitForTransactionRequest(page, evt => evt.contexts?.trace?.op === 'pageload');
    await page.reload();
    const pageload2Event = envelopeRequestParser(await pageload2RequestPromise);

    expect(pageload2Event.contexts?.trace).toBeDefined();
    expect(pageload2Event.contexts?.trace?.links).toBeUndefined();
  });
});
