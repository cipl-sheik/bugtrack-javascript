import { expect, test } from '@playwright/test';
import { URL_PATH } from '@bugtrack/conventions/attributes';
import { PAGELOAD } from '@bugtrack/conventions/op';
import { getSpanOp, waitForStreamedSpan } from '@bugtrack-internal/test-utils';

// Another test loads this page in parallel, so the `[locale]` segment tells the pageload spans apart.
const PAGE_PATH = '/injected-meta-tags/pages-router-client-trace-propagation';

const INJECTED_TRACE_ID = '12345678901234567890123456789012';
const INJECTED_PARENT_SPAN_ID = '1234567890123456';

test('Should continue the trace of injected meta tags instead of the server trace in pages router', async ({
  page,
}) => {
  // Stands in for a mobile SDK that injects the tags into the document of a WebView. They go after the tags Next.js
  // renders for the request, so the order of the tags cannot decide the outcome. Rewriting the response instead is
  // not an option: Chrome denies a document fulfilled by Playwright the requests to the event proxy on localhost.
  await page.addInitScript(
    ({ bugtrackTrace, baggage }) => {
      const observer = new MutationObserver(() => {
        const head = document.head;
        if (!head?.querySelector('meta[name="bugtrack-trace"]') || !head.querySelector('meta[name="baggage"]')) {
          return;
        }
        observer.disconnect();
        for (const [name, content] of [
          ['bugtrack-trace', bugtrackTrace],
          ['baggage', baggage],
        ] as const) {
          const meta = document.createElement('meta');
          meta.name = name;
          meta.content = content;
          head.appendChild(meta);
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    },
    {
      bugtrackTrace: `${INJECTED_TRACE_ID}-${INJECTED_PARENT_SPAN_ID}-1`,
      baggage: `bugtrack-trace_id=${INJECTED_TRACE_ID},bugtrack-sampled=true,bugtrack-sample_rate=1,bugtrack-environment=qa`,
    },
  );

  const pageloadSpanPromise = waitForStreamedSpan('nextjs-15', span => {
    return getSpanOp(span) === PAGELOAD && span.is_segment && span.attributes?.[URL_PATH]?.value === PAGE_PATH;
  });

  await page.goto(PAGE_PATH);

  const pageloadSpan = await pageloadSpanPromise;

  const bugtrackTraceTags = await page
    .locator('meta[name="bugtrack-trace"]')
    .evaluateAll(tags => tags.map(tag => tag.getAttribute('content')));

  // The browser SDK falls back to the first `bugtrack-trace` tag. With the injected tag last, that fallback cannot be
  // what makes this test pass.
  expect(bugtrackTraceTags).toHaveLength(2);
  expect(bugtrackTraceTags[0]).not.toContain(INJECTED_TRACE_ID);
  expect(bugtrackTraceTags[1]).toContain(INJECTED_TRACE_ID);
  expect(pageloadSpan.trace_id).toBe(INJECTED_TRACE_ID);
  expect(pageloadSpan.parent_span_id).toBe(INJECTED_PARENT_SPAN_ID);
});
