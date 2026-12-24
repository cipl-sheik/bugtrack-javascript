import { expect, test } from '@playwright/test';
import type { SerializedStreamedSpan } from '@bugtrack-internal/test-utils';
import { getSpanOp, waitForStreamedSpan, waitForStreamedSpans } from '@bugtrack-internal/test-utils';

const APP_NAME = 'astro-7';

test.describe('tracing in static/pre-rendered routes', () => {
  test('only sends client pageload span with traceId from pre-rendered <meta> tags', async ({ page }) => {
    const streamedSpans: SerializedStreamedSpan[] = [];
    void waitForStreamedSpans(APP_NAME, spans => {
      streamedSpans.push(...spans);
      return false;
    });

    const clientPageloadSpanPromise = waitForStreamedSpan(APP_NAME, span => {
      return getSpanOp(span) === 'pageload' && span.is_segment && span.name === '/test-static';
    });

    await page.goto('/test-static');

    const clientPageloadSpan = await clientPageloadSpanPromise;

    const bugtrackTraceMetaTags = await page.locator('meta[name="bugtrack-trace"]').count();
    expect(bugtrackTraceMetaTags).toBe(0);

    const baggageMetaTags = await page.locator('meta[name="baggage"]').count();
    expect(baggageMetaTags).toBe(0);

    expect(clientPageloadSpan.trace_id).toMatch(/[a-f0-9]{32}/);
    expect(clientPageloadSpan.parent_span_id).toBeUndefined();

    expect(await page.locator('meta[name="bugtrack-cache-origin"]').getAttribute('content')).toBe('');

    expect(clientPageloadSpan.attributes).toMatchObject({
      'bugtrack.op': { value: 'pageload', type: 'string' },
      'bugtrack.origin': { value: 'auto.pageload.astro', type: 'string' },
      'bugtrack.segment.name.source': { value: 'route', type: 'string' },
      'page.server_rendering.type': { value: 'static', type: 'string' },
    });
    // The build rendered the page, so the age is the time since the build.
    const renderStart = Number(await page.locator('meta[name="bugtrack-render-start"]').getAttribute('content'));
    expect(clientPageloadSpan.attributes['page.server_rendering.age']).toEqual({
      type: 'integer',
      value: Math.max(0, Math.floor(clientPageloadSpan.start_timestamp - renderStart)),
    });
    // The build sends no spans, so there is no render to link.
    expect(clientPageloadSpan.links).toBeUndefined();

    await page.waitForTimeout(1000); // wait another sec to ensure no server span is sent

    // The route is pre-rendered, so the request never reaches the SSR middleware and no server span
    // exists for it.
    expect(
      streamedSpans.filter(
        span =>
          getSpanOp(span) === 'http.server' && String(span.attributes['url.path']?.value).startsWith('/test-static'),
      ),
    ).toEqual([]);
  });
});
