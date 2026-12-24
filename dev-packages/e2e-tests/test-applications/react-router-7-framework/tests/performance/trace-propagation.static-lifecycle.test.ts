import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';
import { APP_NAME } from '../constants';

test.describe('Trace propagation', () => {
  test('should inject metatags in ssr pageload', async ({ page }) => {
    await page.goto(`/`);
    const bugtrackTraceContent = await page.getAttribute('meta[name="bugtrack-trace"]', 'content');
    expect(bugtrackTraceContent).toBeDefined();
    expect(bugtrackTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}-[01]$/);
    const baggageContent = await page.getAttribute('meta[name="baggage"]', 'content');
    expect(baggageContent).toBeDefined();
    expect(baggageContent).toContain('bugtrack-environment=qa');
    expect(baggageContent).toContain('bugtrack-public_key=');
    expect(baggageContent).toContain('bugtrack-trace_id=');
    expect(baggageContent).toContain('bugtrack-transaction=');
    expect(baggageContent).toContain('bugtrack-sampled=');
  });

  test('should have trace connection', async ({ page }) => {
    const serverTxPromise = waitForTransaction(APP_NAME, async transactionEvent => {
      return transactionEvent.transaction === 'GET /';
    });

    const clientTxPromise = waitForTransaction(APP_NAME, async transactionEvent => {
      return transactionEvent.transaction === '/';
    });

    await page.goto(`/`);
    const serverTx = await serverTxPromise;
    const clientTx = await clientTxPromise;

    expect(clientTx.contexts?.trace?.trace_id).toEqual(serverTx.contexts?.trace?.trace_id);

    const requestHandlerSpan = serverTx.spans?.find(span => span.op === 'handler');

    expect(requestHandlerSpan).toBeDefined();
    expect(clientTx.contexts?.trace?.parent_span_id).toBe(requestHandlerSpan?.span_id);
  });

  test('should not have trace connection for prerendered pages', async ({ page }) => {
    await page.goto('/performance/static');

    const bugtrackTraceElement = await page.$('meta[name="bugtrack-trace"]');
    expect(bugtrackTraceElement).toBeNull();
  });
});
