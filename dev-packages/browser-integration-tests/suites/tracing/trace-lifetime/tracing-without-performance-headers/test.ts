import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import {
  eventAndTraceHeaderRequestParser,
  shouldSkipTracingTest,
  waitForErrorRequest,
} from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

const META_TAG_TRACE_ID = '12345678901234567890123456789012';
const META_TAG_PARENT_SPAN_ID = '1234567890123456';
const META_TAG_BAGGAGE =
  'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-public_key=public,bugtrack-release=1.0.0,bugtrack-environment=prod,bugtrack-sample_rand=0.42';

bugtrackTest('error on initial page has traceId from server timing headers', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({
    testDir: __dirname,
    responseHeaders: {
      'Server-Timing': `bugtrack-trace;desc=${META_TAG_TRACE_ID}-${META_TAG_PARENT_SPAN_ID}, baggage;desc="${META_TAG_BAGGAGE}"`,
    },
  });
  await page.goto(url);

  const errorEventPromise = waitForErrorRequest(page).then(eventAndTraceHeaderRequestParser);

  await page.locator('#errorBtn').click();
  const [errorEvent, errorTraceHeader] = await errorEventPromise;

  expect(errorEvent.type).toEqual(undefined);
  expect(errorEvent.contexts?.trace).toEqual({
    trace_id: META_TAG_TRACE_ID,
    parent_span_id: META_TAG_PARENT_SPAN_ID,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });

  expect(errorTraceHeader).toEqual({
    environment: 'prod',
    public_key: 'public',
    release: '1.0.0',
    trace_id: META_TAG_TRACE_ID,
    sample_rand: '0.42',
  });
});
