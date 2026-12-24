import { PAGELOAD } from '@bugtrack/conventions/op';
import { BUGTRACK_CANCELLATION_REASON } from '@bugtrack/conventions/attributes';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, shouldSkipTracingTest, waitForTransactionRequest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('should finish pageload transaction when the page goes background', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const pageloadPromise = waitForTransactionRequest(page, event => event.contexts?.trace?.op === PAGELOAD);

  await page.goto(url);
  await page.locator('#go-background').click();

  const pageloadTransaction = envelopeRequestParser(await pageloadPromise);

  expect(pageloadTransaction.contexts?.trace?.op).toBe(PAGELOAD);
  expect(pageloadTransaction.contexts?.trace?.status).toBe('cancelled');
  expect(pageloadTransaction.contexts?.trace?.data?.[BUGTRACK_CANCELLATION_REASON]).toBe('document.hidden');
});
