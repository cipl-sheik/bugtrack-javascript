import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';

test.describe('Trace propagation', () => {
  test('should inject metatags in ssr pageload', async ({ page }) => {
    await page.goto('/');

    const bugtrackTraceContent = await page.getAttribute('meta[name="bugtrack-trace"]', 'content');
    expect(bugtrackTraceContent).toBeDefined();
    expect(bugtrackTraceContent).toMatch(/^[a-f0-9]{32}-[a-f0-9]{16}-[01]$/);

    const baggageContent = await page.getAttribute('meta[name="baggage"]', 'content');
    expect(baggageContent).toBeDefined();
    expect(baggageContent).toContain('bugtrack-environment=qa');
    expect(baggageContent).toContain('bugtrack-public_key=');
    expect(baggageContent).toContain('bugtrack-trace_id=');
    expect(baggageContent).toContain('bugtrack-sampled=');
  });

  test('should have trace connection between server and client', async ({ page }) => {
    const serverTxPromise = waitForTransaction('tanstackstart-react-static', transactionEvent => {
      return transactionEvent?.contexts?.trace?.op === 'http.server' && transactionEvent?.transaction === 'GET /';
    });

    const clientTxPromise = waitForTransaction('tanstackstart-react-static', transactionEvent => {
      return transactionEvent?.contexts?.trace?.op === 'pageload' && transactionEvent?.transaction === '/';
    });

    await page.goto('/');

    const serverTx = await serverTxPromise;
    const clientTx = await clientTxPromise;

    expect(clientTx.contexts?.trace?.trace_id).toBe(serverTx.contexts?.trace?.trace_id);
  });
});
