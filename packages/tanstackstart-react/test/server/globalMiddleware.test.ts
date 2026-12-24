import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CODE_FUNCTION_NAME,
  HTTP_REQUEST_METHOD,
  BUGTRACK_DESCRIPTION,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { FUNCTION } from '@bugtrack/conventions/op';

const captureExceptionSpy = vi.fn();
const startSpanSpy = vi.fn((_: unknown, callback: () => unknown) => callback());
// Span streaming is the default trace lifecycle; `undefined` stands for a not-yet-initialized SDK.
const getClientSpy = vi.fn<() => { getOptions: () => { traceLifecycle: string } } | undefined>(() => undefined);

vi.mock('@bugtrack/core', async importOriginal => {
  const original = await importOriginal();
  return {
    ...original,
    captureException: (...args: unknown[]) => captureExceptionSpy(...args),
    getClient: () => getClientSpy(),
    startSpan: (options: unknown, callback: () => unknown) => startSpanSpy(options, callback),
  };
});

// Import after mocks are set up
const { bugtrackGlobalRequestMiddleware, bugtrackGlobalFunctionMiddleware } =
  await import('../../src/server/globalMiddleware');

describe('bugtrackGlobalRequestMiddleware', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('does not capture error when next() succeeds', async () => {
    const next = vi.fn().mockResolvedValue('success');

    const serverFn = bugtrackGlobalRequestMiddleware.options.server!;
    const result = await serverFn({ next });

    expect(result).toBe('success');
    expect(captureExceptionSpy).not.toHaveBeenCalled();
  });

  it('has __BUGTRACK_INTERNAL__ flag set', () => {
    expect((bugtrackGlobalRequestMiddleware as unknown as Record<string, unknown>)['__BUGTRACK_INTERNAL__']).toBe(true);
  });
});

describe('bugtrackGlobalFunctionMiddleware', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('has __BUGTRACK_INTERNAL__ flag set', () => {
    expect((bugtrackGlobalFunctionMiddleware as unknown as Record<string, unknown>)['__BUGTRACK_INTERNAL__']).toBe(true);
  });

  describe('server function span', () => {
    afterEach(() => {
      getClientSpy.mockReturnValue(undefined);
    });

    it('keeps the request path in the span name without span streaming', async () => {
      getClientSpy.mockReturnValue({ getOptions: () => ({ traceLifecycle: 'static' }) });

      const serverFn = bugtrackGlobalFunctionMiddleware.options.server!;
      await serverFn({ next: vi.fn().mockResolvedValue('ok'), method: 'GET', serverFnMeta: { name: 'testLog' } });

      // The resolved function name is useful in both lifecycles; only the description is a streaming workaround.
      expect(startSpanSpy).toHaveBeenCalledWith(
        {
          name: 'GET /_serverFn/testLog',
          attributes: {
            [BUGTRACK_ORIGIN]: 'auto.function.tanstackstart.server',
            [BUGTRACK_OP]: FUNCTION,
            [CODE_FUNCTION_NAME]: 'testLog',
            [HTTP_REQUEST_METHOD]: 'GET',
          },
        },
        expect.any(Function),
      );
    });

    it('falls back to a generic name without server function metadata', async () => {
      getClientSpy.mockReturnValue({ getOptions: () => ({ traceLifecycle: 'stream' }) });

      const serverFn = bugtrackGlobalFunctionMiddleware.options.server!;
      await serverFn({ next: vi.fn().mockResolvedValue('ok') });

      expect(startSpanSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'serverFn',
          attributes: expect.objectContaining({ [BUGTRACK_DESCRIPTION]: 'GET /_serverFn/serverFn' }),
        }),
        expect.any(Function),
      );
    });
  });
});
