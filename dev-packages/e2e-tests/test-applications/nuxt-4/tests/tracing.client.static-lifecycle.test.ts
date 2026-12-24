import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';
import type { Span } from '@bugtrack/nuxt';

test('sends a pageload root span with a parameterized URL', async ({ page }) => {
  const transactionPromise = waitForTransaction('nuxt-4', async transactionEvent => {
    return (
      transactionEvent.transaction === '/test-param/:param()' &&
      transactionEvent.contexts?.trace?.data?.['url.path'] === '/test-param/1234'
    );
  });

  await page.goto(`/test-param/1234`);

  const rootSpan = await transactionPromise;

  expect(rootSpan).toMatchObject({
    contexts: {
      trace: {
        data: {
          'bugtrack.segment.name.source': 'route',
          'bugtrack.origin': 'auto.pageload.vue',
          'bugtrack.op': 'pageload',
          'params.param': '1234',
          'url.template': '/test-param/:param()',
          'url.path': '/test-param/1234',
          'url.full': expect.stringMatching(/^https?:\/\/localhost:\d+\/test-param\/1234$/),
        },
        op: 'pageload',
        origin: 'auto.pageload.vue',
      },
    },
    transaction: '/test-param/:param()',
    transaction_info: {
      source: 'route',
    },
  });
});

test('sends a navigation root span with a parameterized URL', async ({ page }) => {
  const transactionPromise = waitForTransaction('nuxt-4', async transactionEvent => {
    return (
      transactionEvent.contexts?.trace?.op === 'navigation' && transactionEvent.transaction === '/test-param/:param()'
    );
  });

  await page.goto(`/`);
  await page.getByText('Fetch Param').click();

  const rootSpan = await transactionPromise;

  expect(rootSpan).toMatchObject({
    contexts: {
      trace: {
        data: {
          'bugtrack.segment.name.source': 'route',
          'bugtrack.origin': 'auto.navigation.vue',
          'bugtrack.op': 'navigation',
          'params.param': '1234',
          'url.template': '/test-param/:param()',
          'url.path': '/test-param/1234',
          'url.full': expect.stringMatching(/^https?:\/\/localhost:\d+\/test-param\/1234$/),
        },
        op: 'navigation',
        origin: 'auto.navigation.vue',
      },
    },
    transaction: '/test-param/:param()',
    transaction_info: {
      source: 'route',
    },
  });
});

test('sends component tracking spans when `trackComponents` is enabled', async ({ page }) => {
  const transactionPromise = waitForTransaction('nuxt-4', async transactionEvent => {
    return transactionEvent.transaction === '/client-error';
  });

  await page.goto(`/client-error`);

  const rootSpan = await transactionPromise;
  const errorButtonSpan = rootSpan.spans.find((span: Span) => span.description === 'Vue <ErrorButton>');

  const expected = {
    data: { 'bugtrack.origin': 'auto.ui.vue', 'bugtrack.op': 'ui.mount', 'ui.component_name': 'ErrorButton' },
    description: 'Vue <ErrorButton>',
    op: 'ui.mount',
    parent_span_id: expect.stringMatching(/[a-f0-9]{16}/),
    span_id: expect.stringMatching(/[a-f0-9]{16}/),
    start_timestamp: expect.any(Number),
    timestamp: expect.any(Number),
    trace_id: expect.stringMatching(/[a-f0-9]{32}/),
    origin: 'auto.ui.vue',
  };

  expect(errorButtonSpan).toMatchObject(expected);
});
