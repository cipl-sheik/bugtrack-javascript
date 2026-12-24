import type { MockedFunction } from 'vitest';
import { describe, beforeEach, vi, expect, it } from 'vitest';
import type { UndiciRequest } from '../../src/integrations/node-fetch/types';
import { addTracePropagationHeadersToFetchRequest } from '../../src/utils/outgoingFetchRequest';
import { LRUMap } from '@bugtrack/core';
import * as BugTrackCore from '@bugtrack/core';

const mockedGetTraceData: MockedFunction<() => ReturnType<typeof BugTrackCore.getTraceData>> = vi.hoisted(() =>
  vi.fn(() => ({
    'bugtrack-trace': 'trace_id_1-span_id_1-1',
    baggage: 'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
  })),
);

const mockedClientGetOptions: MockedFunction<() => Partial<BugTrackCore.ClientOptions>> = vi.hoisted(() =>
  vi.fn(() => ({
    tracePropagationTargets: ['https://example.com'],
    propagateTraceparent: true,
  })),
);

vi.mock('@bugtrack/core', async () => {
  const actual = await vi.importActual('@bugtrack/core');
  return {
    ...actual,
    getClient: vi.fn(() => ({
      getOptions: mockedClientGetOptions,
    })),
    shouldPropagateTraceForUrl: () => true,
    getTraceData: mockedGetTraceData,
  };
});

describe('addTracePropagationHeadersToFetchRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("doesn't add headers if shouldPropagateTraceForUrl returns false", () => {
    vi.spyOn(BugTrackCore, 'shouldPropagateTraceForUrl').mockReturnValueOnce(false);

    const request = {
      headers: [] as string[],
      origin: 'https://some-service.com',
      path: '/api/test',
    } as UndiciRequest;

    addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

    expect(request.headers).toEqual([]);
  });

  describe('when headers are an array', () => {
    it('adds bugtrack-trace and baggage headers to request', () => {
      const request = {
        headers: [] as string[],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
      ]);
    });

    it('adds bugtrack-trace, baggage and traceparent headers to request', () => {
      mockedGetTraceData.mockReturnValueOnce({
        'bugtrack-trace': 'trace_id_1-span_id_1-1',
        baggage: 'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
        traceparent: '00-trace_id_1-span_id_1-01',
      });

      const request = {
        headers: [] as string[],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
        'traceparent',
        '00-trace_id_1-span_id_1-01',
        'baggage',
        'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
      ]);
    });

    it('preserves non-bugtrack entries in existing baggage header', () => {
      const request = {
        headers: ['baggage', 'other=entry,not=bugtrack'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'baggage',
        'other=entry,not=bugtrack,bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
      ]);
    });

    it('preserves pre-existing traceparent header', () => {
      mockedGetTraceData.mockReturnValueOnce({
        'bugtrack-trace': 'trace_id_1-span_id_1-1',
        baggage: 'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
        traceparent: '00-trace_id_1-span_id_1-01',
      });

      const request = {
        headers: ['traceparent', '00-some-other-trace_id-span_id_x-01'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'traceparent',
        '00-some-other-trace_id-span_id_x-01',
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
      ]);
    });

    describe('when bugtrack-trace is already set', () => {
      it("preserves original bugtrack-trace header doesn't add baggage", () => {
        const request = {
          headers: ['bugtrack-trace', 'trace_id_2-span_id_2-1'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual(['bugtrack-trace', 'trace_id_2-span_id_2-1']);
      });

      it('preserves original baggage header', () => {
        const request = {
          headers: [
            'bugtrack-trace',
            'trace_id_2-span_id_2-1',
            'baggage',
            'bugtrack-trace_id=trace_id_2,bugtrack-sampled=true,bugtrack-environment=staging',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'bugtrack-trace',
          'trace_id_2-span_id_2-1',
          'baggage',
          'bugtrack-trace_id=trace_id_2,bugtrack-sampled=true,bugtrack-environment=staging',
        ]);
      });

      it("doesn't add traceparent header even if propagateTraceparent is true", () => {
        mockedGetTraceData.mockReturnValueOnce({
          'bugtrack-trace': 'trace_id_2-span_id_2-1',
          baggage: 'bugtrack-trace_id=trace_id_2,bugtrack-sampled=true,bugtrack-environment=staging',
          traceparent: '00-trace_id_2-span_id_2-01',
        });

        const request = {
          headers: ['bugtrack-trace', 'trace_id_2-span_id_2-1'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual(['bugtrack-trace', 'trace_id_2-span_id_2-1']);
      });
    });

    describe('pre-existing header deduplication', () => {
      it('deduplicates bugtrack-trace and baggage headers', () => {
        const request = {
          headers: [
            'bugtrack-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
            'bugtrack-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'bugtrack-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
        ]);
      });

      it('deduplicates traceparent headers if propagateTraceparent is true', () => {
        mockedClientGetOptions.mockReturnValueOnce({
          tracePropagationTargets: ['https://example.com'],
          propagateTraceparent: true,
        });

        const request = {
          headers: [
            'bugtrack-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
            'traceparent',
            '00-user-trace_id-xyz-1-01',
            'bugtrack-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici',
            'traceparent',
            '00-undici-trace_id-abc-1-01',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'bugtrack-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
          'traceparent',
          '00-user-trace_id-xyz-1-01',
        ]);
      });

      // admittedly an unrealistic edge case but doesn't hurt to test it
      it("doesn't crash with incomplete headers array", () => {
        const request = {
          headers: [
            'bugtrack-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
            'bugtrack-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici',
            'baggage', // only the key, no value
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'bugtrack-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'bugtrack-trace_id=user-trace_id-xyz-1,bugtrack-sampled=true,bugtrack-environment=user',
        ]);
      });

      it('dedupes multiple baggage headers with bugtrack- values keeps non-bugtrack values around', () => {
        const request = {
          headers: [
            'bugtrack-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'user-added=value,another=one',
            'baggage',
            'yet-another=value,another=two',
            'bugtrack-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici,',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'bugtrack-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici,yet-another=value,another=two,user-added=value',
        ]);
      });

      it('dedupes multiple baggage headers keeps non-bugtrack values around', () => {
        const request = {
          headers: ['baggage', 'user-added=value,another=one', 'baggage', 'yet-another=value,another=two'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'baggage',
          'yet-another=value,another=two,user-added=value,bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
          'bugtrack-trace',
          'trace_id_1-span_id_1-1',
        ]);
      });
    });

    it('doesn\'t mistake a header value with "bugtrack-trace" for a bugtrack-trace header', () => {
      const request = {
        headers: ['x-allow-header', 'bugtrack-trace'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'x-allow-header',
        'bugtrack-trace',
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
      ]);
    });

    it('doesn\'t mistake a header value with "baggage" for a bugtrack-trace header', () => {
      const request = {
        headers: ['x-allow-header', 'baggage'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'x-allow-header',
        'baggage',
        'bugtrack-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging',
      ]);
    });
  });

  describe('when headers are a string', () => {
    it('adds bugtrack-trace and baggage headers to request', () => {
      const request = {
        headers: '',
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toBe(
        'bugtrack-trace: trace_id_1-span_id_1-1\r\n' +
          'baggage: bugtrack-trace_id=trace_id_1,bugtrack-sampled=true,bugtrack-environment=staging\r\n',
      );
    });

    describe('when bugtrack-trace is already set', () => {
      it("preserves original bugtrack-trace header doesn't add baggage", () => {
        const request = {
          headers: 'bugtrack-trace: trace_id_2-span_id_2-1\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe('bugtrack-trace: trace_id_2-span_id_2-1\r\n');
      });

      it('preserves the original baggage header', () => {
        const request = {
          headers:
            'bugtrack-trace: trace_id_2-span_id_2-1\r\n' +
            'baggage: bugtrack-trace_id=trace_id_2,bugtrack-sampled=true,bugtrack-environment=staging\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'bugtrack-trace: trace_id_2-span_id_2-1\r\n' +
            'baggage: bugtrack-trace_id=trace_id_2,bugtrack-sampled=true,bugtrack-environment=staging\r\n',
        );
      });
    });

    describe('pre-existing header deduplication', () => {
      it('deduplicates bugtrack-trace and baggage headers', () => {
        const request = {
          headers:
            'bugtrack-trace: user-trace_id-xyz-1\r\n' +
            'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n' +
            'bugtrack-trace: undici-trace_id-abc-1\r\n' +
            'baggage: bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'bugtrack-trace: user-trace_id-xyz-1\r\n' +
            'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n',
        );
      });

      it("doesn't crash with incomplete headers string", () => {
        const request = {
          headers:
            'bugtrack-trace: user-trace_id-xyz-1\r\n' +
            'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n' +
            'bugtrack-trace: undici-trace_id-abc-1\r\n' +
            'baggage: bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici\r\n' +
            'baggage: \r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'bugtrack-trace: user-trace_id-xyz-1\r\n' +
            'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n',
        );
      });
    });

    it("doesn't dedupe nearly-bugtrack-tracing headers", () => {
      const request = {
        headers:
          'bugtrack-trace: user-trace_id-xyz-1\r\n' +
          'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n' +
          'x-bugtrack-trace: custom-trace_id-abc-1\r\n' +
          'x-baggage: bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici\r\n',
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toBe(
        'bugtrack-trace: user-trace_id-xyz-1\r\n' +
          'baggage: bugtrack-trace_id=user-trace_id,bugtrack-sampled=true,bugtrack-environment=user\r\n' +
          'x-bugtrack-trace: custom-trace_id-abc-1\r\n' +
          'x-baggage: bugtrack-trace_id=undici-trace_id-abc-1,bugtrack-sampled=true,bugtrack-environment=undici\r\n',
      );
    });
  });
});
