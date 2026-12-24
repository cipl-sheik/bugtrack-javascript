import type { Client } from '@bugtrack/core';
import * as BugTrackCore from '@bugtrack/core';
import type { IncomingMessage, ServerResponse } from 'http';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  wrapGetInitialPropsWithBugTrack,
  wrapGetServerSidePropsWithBugTrack,
  wrapMiddlewareWithBugTrack,
} from '../../src/common';
import type { EdgeRouteHandler } from '../../src/edge/types';

const startSpanManualSpy = vi.spyOn(BugTrackCore, 'startSpanManual');

describe('data-fetching function wrappers should not create manual spans', () => {
  const route = '/tricks/[trickName]';
  let req: IncomingMessage;
  let res: ServerResponse;

  beforeEach(() => {
    req = { headers: {}, url: 'http://dogs.are.great/tricks/kangaroo' } as IncomingMessage;
    res = { end: vi.fn() } as unknown as ServerResponse;

    vi.spyOn(BugTrackCore, 'hasSpansEnabled').mockReturnValue(true);
    vi.spyOn(BugTrackCore, 'getClient').mockImplementation(() => {
      return {
        getOptions: () => ({}),
        getDsn: () => {},
      } as Client;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test('wrapGetServerSidePropsWithBugTrack', async () => {
    const origFunction = vi.fn(async () => ({ props: {} }));

    const wrappedOriginal = wrapGetServerSidePropsWithBugTrack(origFunction, route);
    await wrappedOriginal({ req, res } as any);

    expect(startSpanManualSpy).not.toHaveBeenCalled();
  });

  test('wrapGetInitialPropsWithBugTrack', async () => {
    const origFunction = vi.fn(async () => ({}));

    const wrappedOriginal = wrapGetInitialPropsWithBugTrack(origFunction);
    await wrappedOriginal({ req, res, pathname: route } as any);

    expect(startSpanManualSpy).not.toHaveBeenCalled();
  });

  test('wrapped function sets route backfill attribute when called within an active span', async () => {
    const mockSetAttribute = vi.fn();
    const mockSetAttributes = vi.fn();
    const mockGetActiveSpan = vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);
    const mockGetRootSpan = vi.spyOn(BugTrackCore, 'getRootSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);

    const origFunction = vi.fn(async () => ({ props: {} }));
    const wrappedOriginal = wrapGetServerSidePropsWithBugTrack(origFunction, route);

    await wrappedOriginal({ req, res } as any);

    expect(mockGetActiveSpan).toHaveBeenCalled();
    expect(mockGetRootSpan).toHaveBeenCalled();
    expect(mockSetAttribute).toHaveBeenCalledWith('bugtrack.route_backfill', '/tricks/[trickName]');
  });

  test('wrapped function does not set route backfill attribute for /_error route', async () => {
    const mockSetAttribute = vi.fn();
    const mockSetAttributes = vi.fn();
    const mockGetActiveSpan = vi.spyOn(BugTrackCore, 'getActiveSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);
    const mockGetRootSpan = vi.spyOn(BugTrackCore, 'getRootSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);

    const origFunction = vi.fn(async () => ({ props: {} }));
    const wrappedOriginal = wrapGetServerSidePropsWithBugTrack(origFunction, '/_error');

    await wrappedOriginal({ req, res } as any);

    expect(mockGetActiveSpan).toHaveBeenCalled();
    expect(mockGetRootSpan).not.toHaveBeenCalled();
    expect(mockSetAttribute).not.toHaveBeenCalled();
  });
});

describe('wrapMiddlewareWithBugTrack', () => {
  afterEach(() => {
    vi.clearAllMocks();
    if ('_bugtrackTunnelRoute' in globalThis) {
      delete (globalThis as any)._bugtrackTunnelRoute;
    }
  });

  test('should process normal request and call original function', async () => {
    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithBugTrack(origFunction);

    const mockRequest = new Request('https://example.com/api/users', { method: 'GET' });

    const result = await wrappedOriginal(mockRequest);

    expect(origFunction).toHaveBeenCalledWith(mockRequest);
    expect(result).toBe(mockReturnValue);
  });

  test('should handle non-Request arguments', async () => {
    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithBugTrack(origFunction);

    const mockArgs = { someProperty: 'value' };

    const result = await wrappedOriginal(mockArgs);

    expect(origFunction).toHaveBeenCalledWith(mockArgs);
    expect(result).toBe(mockReturnValue);
  });

  test('should handle errors in middleware function', async () => {
    const testError = new Error('Test middleware error');
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => {
      throw testError;
    });
    const wrappedOriginal = wrapMiddlewareWithBugTrack(origFunction);

    const mockRequest = new Request('https://example.com/api/users');

    await expect(wrappedOriginal(mockRequest)).rejects.toThrow('Test middleware error');
    expect(origFunction).toHaveBeenCalledWith(mockRequest);
  });

  test('should run the middleware for requests to the tunnel route', async () => {
    (globalThis as any)._bugtrackTunnelRoute = '/monitoring';

    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithBugTrack(origFunction);

    const mockRequest = new Request('https://example.com/monitoring?o=123&p=456', { method: 'POST' });

    const result = await wrappedOriginal(mockRequest);

    expect(origFunction).toHaveBeenCalledWith(mockRequest);
    expect(result).toBe(mockReturnValue);
  });
});
