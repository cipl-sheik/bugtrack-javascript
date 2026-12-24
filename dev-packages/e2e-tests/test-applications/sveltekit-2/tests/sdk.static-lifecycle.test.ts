import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';
import { PAGE_SERVER_RENDERING_AGE, PAGE_SERVER_RENDERING_TYPE } from '@bugtrack/conventions/attributes';
import { PAGELOAD } from '@bugtrack/conventions/op';
import { waitForInitialPageload } from './utils.static-lifecycle';

function bugtrackMetaTagNames(html: string): string[] {
  return [...html.matchAll(/<meta name="(bugtrack-[\w-]+|baggage)"/g)].map(match => match[1] ?? '');
}

test.describe('SDK-internal behavior', () => {
  test("Doesn't inject fetch proxy script for SvelteKit>=2.16.0", async ({ page }) => {
    await waitForInitialPageload(page, { route: '/' });

    // @ts-expect-error this is defined
    await page.waitForFunction(() => typeof window.__BUGTRACK__ === 'object');

    const proxyHandle = await page.evaluate('typeof window._bugtrackFetchProxy');

    // fetch proxy script didn't run
    expect(proxyHandle).toBe('undefined');
  });

  [
    { path: '/prerendered', kind: 'a prerendered page', expected: ['bugtrack-cache-origin', 'bugtrack-render-start'] },
    { path: '/prerendered-shell', kind: 'a prerendered client-side shell', expected: [] },
    { path: '/', kind: 'a server-rendered page', expected: ['bugtrack-trace', 'baggage'] },
  ].forEach(({ path, kind, expected }) => {
    test(`Writes the expected BugTrack meta tags into ${kind} (${path})`, async ({ request }) => {
      const html = await (await request.get(path)).text();

      expect(bugtrackMetaTagNames(html)).toEqual(expected);
    });
  });

  test('Marks the pageload of a prerendered page as statically rendered, without a link', async ({ page }) => {
    const pageloadTxnPromise = waitForTransaction('sveltekit-2', txnEvent => {
      return txnEvent?.transaction === '/prerendered' && txnEvent.contexts?.trace?.op === PAGELOAD;
    });

    await page.goto('/prerendered');
    const renderStart = Number(await page.locator('meta[name="bugtrack-render-start"]').getAttribute('content'));
    const pageloadTxn = await pageloadTxnPromise;

    expect(pageloadTxn.contexts?.trace?.data?.[PAGE_SERVER_RENDERING_TYPE]).toBe('static');
    // The build rendered the page, so the age is the time since the build.
    expect(pageloadTxn.contexts?.trace?.data?.[PAGE_SERVER_RENDERING_AGE]).toBe(
      Math.max(0, Math.floor(pageloadTxn.start_timestamp! - renderStart)),
    );
    expect(pageloadTxn.contexts?.trace?.links).toBeUndefined();
    expect(pageloadTxn.contexts?.trace?.parent_span_id).toBeUndefined();
  });

  test("Doesn't mark the pageload of a prerendered client-side shell", async ({ page }) => {
    const pageloadTxnPromise = waitForTransaction('sveltekit-2', txnEvent => {
      return txnEvent?.transaction === '/prerendered-shell' && txnEvent.contexts?.trace?.op === PAGELOAD;
    });

    await page.goto('/prerendered-shell');
    const pageloadTxn = await pageloadTxnPromise;

    expect(pageloadTxn.contexts?.trace?.data?.[PAGE_SERVER_RENDERING_TYPE]).toBeUndefined();
    expect(pageloadTxn.contexts?.trace?.data?.[PAGE_SERVER_RENDERING_AGE]).toBeUndefined();
    expect(pageloadTxn.contexts?.trace?.parent_span_id).toBeUndefined();
  });
});
