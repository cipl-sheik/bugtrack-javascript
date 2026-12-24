import * as BugTrackCore from '@bugtrack/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wrapMiddlewareWithBugTrack } from '../../src/common/wrapMiddlewareWithBugTrack';

describe('wrapMiddlewareWithBugTrack', () => {
  beforeEach(() => {
    vi.spyOn(BugTrackCore, 'captureException').mockReturnValue('');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not start its own span when the Next.js OTEL root span is already active', async () => {
    vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue({} as BugTrackCore.Span);
    vi.spyOn(BugTrackCore, 'getRootSpan').mockReturnValue({} as BugTrackCore.Span);
    const setCapturedScopesSpy = vi.spyOn(BugTrackCore, 'setCapturedScopesOnSpan').mockReturnValue(undefined);
    const startSpanSpy = vi.spyOn(BugTrackCore, 'startSpan');

    const handler = vi.fn(async (_req: Request) => new Response('ok'));
    const wrapped = wrapMiddlewareWithBugTrack(handler);

    await wrapped(new Request('https://example.com/foo', { method: 'GET' }));

    // The middleware runs and our forked scopes are bound to the existing OTEL root span...
    expect(handler).toHaveBeenCalledTimes(1);
    expect(setCapturedScopesSpy).toHaveBeenCalledTimes(1);
    // ...but the wrapper never starts a span itself - the `Middleware.execute` span is the transaction.
    expect(startSpanSpy).not.toHaveBeenCalled();
  });

  it('does not start its own span when no span is active', async () => {
    vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue(undefined);
    const startSpanSpy = vi.spyOn(BugTrackCore, 'startSpan');

    const handler = vi.fn(async (_req: Request) => new Response('ok'));
    const wrapped = wrapMiddlewareWithBugTrack(handler);

    await wrapped(new Request('https://example.com/foo', { method: 'GET' }));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(startSpanSpy).not.toHaveBeenCalled();
  });

  it('names errors of the middleware like its segment', async () => {
    const globalWithInjectedValues = BugTrackCore.GLOBAL_OBJ as typeof BugTrackCore.GLOBAL_OBJ & {
      _bugtrackRouteManifest?: string;
    };
    globalWithInjectedValues._bugtrackRouteManifest = JSON.stringify({
      staticRoutes: [],
      dynamicRoutes: [{ path: '/users/:id', regex: '^/users/([^/]+)$', paramNames: ['id'] }],
    });
    vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue(undefined);

    try {
      const transactionNames: (string | undefined)[] = [];
      const wrapped = wrapMiddlewareWithBugTrack(async (_req: Request) => {
        transactionNames.push(BugTrackCore.getCurrentScope().getScopeData().transactionName);
        return new Response('ok');
      });

      await wrapped(new Request('https://example.com/users/123?tab=posts', { method: 'GET' }));
      await wrapped(new Request('https://example.com/unknown', { method: 'POST' }));

      expect(transactionNames).toEqual(['middleware GET /users/[id]', 'middleware POST']);
    } finally {
      globalWithInjectedValues._bugtrackRouteManifest = undefined;
    }
  });

  it('captures errors thrown by the middleware when a root span is already active', async () => {
    vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue({} as BugTrackCore.Span);
    vi.spyOn(BugTrackCore, 'getRootSpan').mockReturnValue({} as BugTrackCore.Span);
    vi.spyOn(BugTrackCore, 'setCapturedScopesOnSpan').mockReturnValue(undefined);
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException').mockReturnValue('');

    const error = new Error('boom');
    const handler = vi.fn(async (_req: Request) => {
      throw error;
    });
    const wrapped = wrapMiddlewareWithBugTrack(handler);

    await expect(wrapped(new Request('https://example.com/foo', { method: 'GET' }))).rejects.toThrow('boom');

    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { type: 'auto.function.nextjs.wrap_middleware', handled: false },
      }),
    );
  });

  it('captures errors thrown by the middleware when no span is active', async () => {
    vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue(undefined);
    const captureExceptionSpy = vi.spyOn(BugTrackCore, 'captureException').mockReturnValue('');

    const error = new Error('boom');
    const handler = vi.fn(async (_req: Request) => {
      throw error;
    });
    const wrapped = wrapMiddlewareWithBugTrack(handler);

    await expect(wrapped(new Request('https://example.com/foo', { method: 'GET' }))).rejects.toThrow('boom');

    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
  });
});
