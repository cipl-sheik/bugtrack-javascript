import { expect, test } from '@playwright/test';
import { collectStreamedSpans, getSpanOp } from '@bugtrack-internal/test-utils';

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
    const spansPromise = collectStreamedSpans('tanstackstart-react', spans => {
      return (
        spans.some(
          span => span.is_segment && getSpanOp(span) === 'http.server' && span.attributes['url.path']?.value === '/',
        ) &&
        spans.some(
          span =>
            span.is_segment &&
            getSpanOp(span) === 'pageload' &&
            (span.name === '/' || span.attributes['url.path']?.value === '/'),
        )
      );
    });

    await page.goto('/');

    const spans = await spansPromise;
    const serverSpan = spans.find(
      span => span.is_segment && getSpanOp(span) === 'http.server' && span.attributes['url.path']?.value === '/',
    );
    const clientSpan = spans.find(span => span.is_segment && getSpanOp(span) === 'pageload');

    expect(serverSpan).toBeDefined();
    expect(clientSpan).toBeDefined();
    expect(clientSpan?.trace_id).toBe(serverSpan?.trace_id);
  });
});
