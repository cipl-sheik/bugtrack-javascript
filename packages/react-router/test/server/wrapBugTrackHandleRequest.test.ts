import { BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_ROUTE, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { getActiveSpan, getRootSpan } from '@bugtrack/core';
import { flushIfServerless } from '@bugtrack/core/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { wrapBugTrackHandleRequest } from '../../src/server/wrapBugTrackHandleRequest';

vi.mock('@bugtrack/core', () => ({
  SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN: 'bugtrack.origin',
  getActiveSpan: vi.fn(),
  getRootSpan: vi.fn(),
  updateSpanName: vi.fn(),
  getCurrentScope: vi.fn(() => ({ setTransactionName: vi.fn() })),
  GLOBAL_OBJ: globalThis,
}));

vi.mock('@bugtrack/core/server', () => ({
  flushIfServerless: vi.fn(),
}));

describe('wrapBugTrackHandleRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset global flag for unstable instrumentation
    delete (globalThis as any).__bugtrackReactRouterServerInstrumentationUsed;
  });

  test('should call original handler with same parameters', async () => {
    const originalHandler = vi.fn().mockResolvedValue('original response');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const request = new Request('https://taco.burrito');
    const responseStatusCode = 200;
    const responseHeaders = new Headers();
    const routerContext = { staticHandlerContext: { matches: [] } } as any;
    const loadContext = {} as any;

    const result = await wrappedHandler(request, responseStatusCode, responseHeaders, routerContext, loadContext);

    expect(originalHandler).toHaveBeenCalledWith(
      request,
      responseStatusCode,
      responseHeaders,
      routerContext,
      loadContext,
    );
    expect(result).toBe('original response');
  });

  test('should set span attributes when parameterized path exists and active span exists', async () => {
    const originalHandler = vi.fn().mockResolvedValue('test');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const mockActiveSpan = {};
    const mockRootSpan = { setAttributes: vi.fn() };

    (getActiveSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockActiveSpan);
    (getRootSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockRootSpan);

    const routerContext = {
      staticHandlerContext: {
        matches: [{ route: { path: 'some-path' } }],
      },
    } as any;

    await wrappedHandler(new Request('https://nacho.queso'), 200, new Headers(), routerContext, {} as any);

    expect(mockRootSpan.setAttributes).toHaveBeenCalledWith({
      [HTTP_ROUTE]: '/some-path',
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
      [BUGTRACK_ORIGIN]: 'auto.http.react_router.request_handler',
    });
  });

  test('should name an index route after its nearest ancestor path, or `/`', async () => {
    const mockRootSpan = { setAttributes: vi.fn() };

    (getActiveSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue({});
    (getRootSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockRootSpan);

    const wrappedHandler = wrapBugTrackHandleRequest(vi.fn().mockResolvedValue('test'));

    const rootIndexContext = {
      staticHandlerContext: { matches: [{ route: { path: '' } }, { route: { index: true } }] },
    } as any;
    await wrappedHandler(new Request('https://nacho.queso/'), 200, new Headers(), rootIndexContext, {} as any);

    expect(mockRootSpan.setAttributes).toHaveBeenLastCalledWith({
      [HTTP_ROUTE]: '/',
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
      [BUGTRACK_ORIGIN]: 'auto.http.react_router.request_handler',
    });

    const nestedIndexContext = {
      staticHandlerContext: {
        matches: [{ route: { path: '' } }, { route: { path: 'dashboard' } }, { route: { index: true } }],
      },
    } as any;
    await wrappedHandler(
      new Request('https://nacho.queso/dashboard'),
      200,
      new Headers(),
      nestedIndexContext,
      {} as any,
    );

    expect(mockRootSpan.setAttributes).toHaveBeenLastCalledWith({
      [HTTP_ROUTE]: '/dashboard',
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
      [BUGTRACK_ORIGIN]: 'auto.http.react_router.request_handler',
    });
  });

  test('should not set span attributes when parameterized path does not exist', async () => {
    const mockActiveSpan = {};
    const mockRootSpan = { setAttributes: vi.fn() };

    (getActiveSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockActiveSpan);
    (getRootSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockRootSpan);

    const originalHandler = vi.fn().mockResolvedValue('test');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const routerContext = {
      staticHandlerContext: {
        matches: [],
      },
    } as any;

    await wrappedHandler(new Request('https://guapo.chulo'), 200, new Headers(), routerContext, {} as any);

    expect(mockRootSpan.setAttributes).not.toHaveBeenCalled();
  });

  test('should not set span attributes when active span does not exist', async () => {
    const originalHandler = vi.fn().mockResolvedValue('test');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const mockRootSpan = { setAttributes: vi.fn() };

    (getActiveSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(null);
    (getRootSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockRootSpan);

    const routerContext = {
      staticHandlerContext: {
        matches: [{ route: { path: 'some-path' } }],
      },
    } as any;

    await wrappedHandler(new Request('https://tio.pepe'), 200, new Headers(), routerContext, {} as any);

    expect(mockRootSpan.setAttributes).not.toHaveBeenCalled();
  });

  test('should call flushIfServerless on successful execution', async () => {
    const originalHandler = vi.fn().mockResolvedValue('success response');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const request = new Request('https://example.com');
    const responseStatusCode = 200;
    const responseHeaders = new Headers();
    const routerContext = { staticHandlerContext: { matches: [] } } as any;
    const loadContext = {} as any;

    await wrappedHandler(request, responseStatusCode, responseHeaders, routerContext, loadContext);

    expect(flushIfServerless).toHaveBeenCalled();
  });

  test('should call flushIfServerless even when original handler throws an error', async () => {
    const mockError = new Error('Handler failed');
    const originalHandler = vi.fn().mockRejectedValue(mockError);
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const request = new Request('https://example.com');
    const responseStatusCode = 200;
    const responseHeaders = new Headers();
    const routerContext = { staticHandlerContext: { matches: [] } } as any;
    const loadContext = {} as any;

    await expect(
      wrappedHandler(request, responseStatusCode, responseHeaders, routerContext, loadContext),
    ).rejects.toThrow('Handler failed');

    expect(flushIfServerless).toHaveBeenCalled();
  });

  test('should propagate errors from original handler', async () => {
    const mockError = new Error('Test error');
    const originalHandler = vi.fn().mockRejectedValue(mockError);
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const request = new Request('https://example.com');
    const responseStatusCode = 500;
    const responseHeaders = new Headers();
    const routerContext = { staticHandlerContext: { matches: [] } } as any;
    const loadContext = {} as any;

    await expect(wrappedHandler(request, responseStatusCode, responseHeaders, routerContext, loadContext)).rejects.toBe(
      mockError,
    );
  });

  test('should set route attributes as fallback when instrumentation API is used (for lazy-only routes)', async () => {
    // Set the global flag indicating instrumentation API is in use
    (globalThis as any).__bugtrackReactRouterServerInstrumentationUsed = true;

    const originalHandler = vi.fn().mockResolvedValue('test');
    const wrappedHandler = wrapBugTrackHandleRequest(originalHandler);

    const mockActiveSpan = {};
    const mockRootSpan = { setAttributes: vi.fn() };

    (getActiveSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockActiveSpan);
    (getRootSpan as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockRootSpan);

    const routerContext = {
      staticHandlerContext: {
        matches: [{ route: { path: 'some-path' } }],
      },
    } as any;

    await wrappedHandler(new Request('https://nacho.queso'), 200, new Headers(), routerContext, {} as any);

    // Should set route attributes without origin (to preserve instrumentation_api origin)
    expect(mockRootSpan.setAttributes).toHaveBeenCalledWith({
      [HTTP_ROUTE]: '/some-path',
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
    });
  });
});
