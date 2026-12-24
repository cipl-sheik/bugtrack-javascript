import type * as BugTrackCore from '@bugtrack/core';
import type * as BugTrackCoreServer from '@bugtrack/core/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Trace data as the SDK would produce it for the active request; empty when nothing is active.
const getTraceData = vi.hoisted(() => vi.fn<() => { 'bugtrack-trace'?: string; baggage?: string }>(() => ({})));

const handleServedTunnelRequest = vi.hoisted(() =>
  vi.fn<(request: Request) => Promise<Response> | undefined>(() => undefined),
);

vi.mock('@bugtrack/core', async importOriginal => ({
  ...(await importOriginal<typeof BugTrackCore>()),
  getTraceData,
}));

vi.mock('@bugtrack/core/server', async importOriginal => ({
  ...(await importOriginal<typeof BugTrackCoreServer>()),
  handleServedTunnelRequest: handleServedTunnelRequest,
}));

import { bugtrackRemixMiddleware } from '../../src/v3/server/middleware';
import type { MatcherLike, RequestContextLike } from '../../src/v3/types';

/** A matcher that resolves every URL to the one pattern, or to nothing. */
function matcherFor(pattern: string | undefined): MatcherLike {
  return {
    add: () => {},
    matchAll: () => (pattern ? [{ data: { pattern: { source: pattern }, method: 'GET' }, params: {} }] : []),
  };
}

function contextFor(url: string, headers: Record<string, string> = {}): RequestContextLike {
  return { request: new Request(url, { headers }), url: new URL(url), method: 'GET', params: {} };
}

describe('bugtrackRemixMiddleware', () => {
  beforeEach(() => {
    getTraceData.mockReturnValue({});
    handleServedTunnelRequest.mockReturnValue(undefined);
  });

  it('answers tunnel requests before route matching and the rest of the chain', async () => {
    const tunnelResponse = new Response('forwarded');
    handleServedTunnelRequest.mockReturnValue(Promise.resolve(tunnelResponse));
    const next = vi.fn();
    const context = contextFor('http://x/abc123');

    const response = await bugtrackRemixMiddleware(matcherFor('/'))(context, next);

    expect(response).toBe(tunnelResponse);
    expect(handleServedTunnelRequest).toHaveBeenCalledWith(context.request);
    expect(next).not.toHaveBeenCalled();
  });

  it('propagates the trace to HTML responses through Server-Timing, ahead of the route', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1', baggage: 'bugtrack-trace_id=abc' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/users/:id'));

    const response = await middleware(
      contextFor('http://x/users/1', { accept: 'text/html' }),
      async () => new Response(''),
    );

    expect(response.headers.get('server-timing')).toBe(
      'bugtrack-trace;desc="abc-def-1", baggage;desc="bugtrack-trace_id=abc", bugtrack-route;desc="/users/:id"',
    );
  });

  it('propagates the trace even when no route matched', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor(undefined));

    const response = await middleware(
      contextFor('http://x/nope', { accept: 'text/html' }),
      async () => new Response(''),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-trace;desc="abc-def-1"');
  });

  it.each([
    ['public', 'public, max-age=60'],
    ['s-maxage', 's-maxage=300'],
    ['max-age', 'max-age=60'],
  ])('leaves the trace off a response a shared cache may store (%s), keeping the route', async (_why, cacheControl) => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1', baggage: 'bugtrack-trace_id=abc' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: { 'cache-control': cacheControl } }),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-route;desc="/"');
  });

  it.each([
    ['stale-while-revalidate after a zero lifetime', { 'cache-control': 'max-age=0, stale-while-revalidate=60' }],
    ['stale-if-error after a zero shared lifetime', { 'cache-control': 's-maxage=0, stale-if-error=600' }],
    [
      'CDN-Cache-Control over a private Cache-Control',
      { 'cache-control': 'private', 'cdn-cache-control': 'max-age=3600' },
    ],
    [
      'Vercel-CDN-Cache-Control over no-store',
      { 'cache-control': 'no-store', 'vercel-cdn-cache-control': 's-maxage=3600' },
    ],
    ['Cloudflare-CDN-Cache-Control', { 'cloudflare-cdn-cache-control': 'public, max-age=60' }],
    ['Surrogate-Control', { 'surrogate-control': 'max-age=3600' }],
  ])('leaves the trace off a response a CDN or stale-serving cache may reuse (%s)', async (_why, headers) => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers }),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-route;desc="/"');
  });

  it('propagates the trace when the CDN field forbids caching and nothing else allows it', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: { 'cdn-cache-control': 'max-age=0' } }),
    );

    expect(response.headers.get('server-timing')).toContain('bugtrack-trace;desc="abc-def-1"');
  });

  it('leaves the trace off a response with a future Expires and no Cache-Control', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: { expires: new Date(Date.now() + 60_000).toUTCString() } }),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-route;desc="/"');
  });

  it('propagates the trace when max-age=0 overrides a future Expires', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () =>
        new Response('', {
          headers: { 'cache-control': 'max-age=0', expires: new Date(Date.now() + 60_000).toUTCString() },
        }),
    );

    expect(response.headers.get('server-timing')).toContain('bugtrack-trace;desc="abc-def-1"');
  });

  it('propagates the trace when Expires is in the past', async () => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: { expires: 'Thu, 01 Jan 1970 00:00:00 GMT' } }),
    );

    expect(response.headers.get('server-timing')).toContain('bugtrack-trace;desc="abc-def-1"');
  });

  it.each([
    ['private', 'private, max-age=60'],
    ['no-store', 'no-store'],
    ['max-age=0', 'max-age=0, must-revalidate'],
    ['s-maxage=0', 'max-age=3600, s-maxage=0'],
    ['no cache header', undefined],
  ])('propagates the trace on a response only this user can get back (%s)', async (_why, cacheControl) => {
    getTraceData.mockReturnValue({ 'bugtrack-trace': 'abc-def-1' });
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: cacheControl ? { 'cache-control': cacheControl } : {} }),
    );

    expect(response.headers.get('server-timing')).toContain('bugtrack-trace;desc="abc-def-1"');
  });

  it('reports the route on HTML responses through Server-Timing', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor('/users/:id'));

    const response = await middleware(
      contextFor('http://x/users/12345', { accept: 'text/html' }),
      async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-route;desc="/users/:id"');
  });

  it('quotes a pattern that contains header-breaking characters', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor('/files/:name("a\\b")'));

    const response = await middleware(
      contextFor('http://x/files/x', { accept: 'text/html' }),
      async () => new Response(''),
    );

    expect(response.headers.get('server-timing')).toBe('bugtrack-route;desc="/files/:name(\\"a\\\\b\\")"');
  });

  it('keeps an existing Server-Timing header', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    const response = await middleware(
      contextFor('http://x/', { accept: 'text/html' }),
      async () => new Response('', { headers: { 'server-timing': 'db;dur=5' } }),
    );

    expect(response.headers.get('server-timing')).toBe('db;dur=5, bugtrack-route;desc="/"');
  });

  it('adds nothing to a response the browser did not ask for as a document', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor('/api/items/:itemId'));

    const response = await middleware(
      contextFor('http://x/api/items/1', { accept: 'application/json' }),
      async () => new Response('{}'),
    );

    expect(response.headers.has('server-timing')).toBe(false);
  });

  it('adds nothing when no route matched and no trace is active', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor(undefined));

    const response = await middleware(
      contextFor('http://x/nope', { accept: 'text/html' }),
      async () => new Response('Not Found', { status: 404 }),
    );

    expect(response.headers.has('server-timing')).toBe(false);
  });

  it('leaves a response with immutable headers alone, without failing the request', async () => {
    const middleware = bugtrackRemixMiddleware(matcherFor('/'));

    // `Response.error()` is the one constructor that yields immutable headers, like a passed through
    // `fetch()` response does.
    const response = await middleware(contextFor('http://x/', { accept: 'text/html' }), async () => Response.error());

    expect(response.headers.has('server-timing')).toBe(false);
  });
});
