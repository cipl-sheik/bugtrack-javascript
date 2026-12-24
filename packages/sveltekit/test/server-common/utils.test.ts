import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCloudflareExecutionContext,
  getTracePropagationData,
  setCloudflareExecutionContextFallback,
} from '../../src/server-common/utils';

const MOCK_REQUEST_EVENT: any = {
  request: {
    headers: {
      get: (key: string) => {
        if (key === 'bugtrack-trace') {
          return '1234567890abcdef1234567890abcdef-1234567890abcdef-1';
        }

        if (key === 'baggage') {
          return (
            'bugtrack-environment=production,bugtrack-release=1.0.0,bugtrack-transaction=dogpark,' +
            'bugtrack-public_key=dogsarebadatkeepingsecrets,' +
            'bugtrack-trace_id=1234567890abcdef1234567890abcdef,bugtrack-sample_rate=1'
          );
        }

        return null;
      },
    },
  },
};

describe('getTracePropagationData', () => {
  it('returns bugtrackTrace & baggage strings if both are available', () => {
    const event: any = MOCK_REQUEST_EVENT;

    const { bugtrackTrace, baggage } = getTracePropagationData(event);

    expect(bugtrackTrace).toEqual('1234567890abcdef1234567890abcdef-1234567890abcdef-1');
    expect(baggage?.split(',').sort()).toEqual([
      'bugtrack-environment=production',
      'bugtrack-public_key=dogsarebadatkeepingsecrets',
      'bugtrack-release=1.0.0',
      'bugtrack-sample_rate=1',
      'bugtrack-trace_id=1234567890abcdef1234567890abcdef',
      'bugtrack-transaction=dogpark',
    ]);
  });

  it('returns empty if the necessary header is not available', () => {
    const event: any = { request: { headers: { get: () => undefined } } };
    const { bugtrackTrace, baggage } = getTracePropagationData(event);

    expect(bugtrackTrace).toBe('');
    expect(baggage).toBeUndefined();
  });
});

describe('getCloudflareExecutionContext', () => {
  afterEach(() => {
    setCloudflareExecutionContextFallback(undefined);
  });

  it.each([
    ['context', 'adapter-cloudflare <= 7'],
    ['ctx', 'adapter-cloudflare 8'],
  ])('reads platform.%s (%s)', platformKey => {
    const ctx = { waitUntil: vi.fn() };

    expect(getCloudflareExecutionContext({ [platformKey]: ctx })).toBe(ctx);
  });

  it('returns undefined without a platform and without a registered fallback', () => {
    expect(getCloudflareExecutionContext(undefined)).toBeUndefined();
    expect(getCloudflareExecutionContext({})).toBeUndefined();
  });

  // `adapter-cloudflare` >= 8.0.0-next.7 passes no `platform` object at all
  it('falls back to the registered provider when the platform carries no execution context', () => {
    const fallbackCtx = { waitUntil: vi.fn() };
    setCloudflareExecutionContextFallback(() => fallbackCtx);

    expect(getCloudflareExecutionContext(undefined)).toBe(fallbackCtx);
    expect(getCloudflareExecutionContext({})).toBe(fallbackCtx);
  });

  it('prefers the execution context on the platform over the fallback', () => {
    const ctx = { waitUntil: vi.fn() };
    setCloudflareExecutionContextFallback(() => ({ waitUntil: vi.fn() }));

    expect(getCloudflareExecutionContext({ ctx })).toBe(ctx);
  });
});
