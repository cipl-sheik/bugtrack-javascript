import { expect } from '@playwright/test';
import type * as BugTrackBrowser from '@bugtrack/browser';
import { bugtrackTest } from '../../../../utils/fixtures';
import {
  envelopeRequestParser,
  waitForErrorRequest,
  runScriptInSandbox,
  shouldSkipTracingTest,
} from '../../../../utils/helpers';
import { waitForStreamedSpan } from '../../../../utils/spanUtils';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('should capture an error within a sync startSpan callback', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const spanPromise = waitForStreamedSpan(page, span => span.name === 'parent_span');
  const errorPromise = waitForErrorRequest(page);

  await page.goto(url);

  // Force a span envelope to arrive before the error so the error waiter must ignore it.
  const precedingSpanPromise = waitForStreamedSpan(page, span => span.name === 'preceding_span');
  await page.evaluate(async () => {
    const BugTrack = (window as typeof window & { BugTrack: typeof BugTrackBrowser }).BugTrack;
    BugTrack.startSpan({ name: 'preceding_span' }, () => undefined);
    await BugTrack.flush();
  });
  await precedingSpanPromise;

  await runScriptInSandbox(page, {
    content: `
      function run() {
        BugTrack.startSpan({ name: 'parent_span' }, () => {
          throw new Error('Sync Error');
        });
      }

      setTimeout(run);
      `,
  });

  const [span, errorRequest] = await Promise.all([spanPromise, errorPromise]);
  const err = envelopeRequestParser(errorRequest);

  expect(span.name).toBe('parent_span');
  expect(span.status).toBe('error');
  expect(err?.exception?.values?.[0]?.value).toBe('Sync Error');
});
