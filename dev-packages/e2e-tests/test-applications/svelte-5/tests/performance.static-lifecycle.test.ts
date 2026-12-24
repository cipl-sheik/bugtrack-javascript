import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';

test('sends a pageload transaction with component tracking init spans', async ({ page }) => {
  const transactionPromise = waitForTransaction('svelte-5', async transactionEvent => {
    return !!transactionEvent?.transaction && transactionEvent.contexts?.trace?.op === 'pageload';
  });

  await page.goto(`/`);

  const pageloadTransaction = await transactionPromise;

  expect(pageloadTransaction).toMatchObject({
    contexts: {
      trace: {
        op: 'pageload',
        origin: 'auto.pageload.browser',
      },
    },
    transaction: '/',
    transaction_info: {
      source: 'url',
    },
  });

  expect(pageloadTransaction.spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        op: 'ui.mount',
        description: '<App>',
        data: {
          'bugtrack.op': 'ui.mount',
          'bugtrack.origin': 'auto.ui.svelte',
          'ui.component_name': 'App',
        },
      }),
      expect.objectContaining({
        op: 'ui.mount',
        description: '<Counter>',
        data: {
          'bugtrack.op': 'ui.mount',
          'bugtrack.origin': 'auto.ui.svelte',
          'ui.component_name': 'Counter',
        },
      }),
    ]),
  );
});
