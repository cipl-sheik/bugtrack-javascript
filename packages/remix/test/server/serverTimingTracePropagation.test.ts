import { getTraceServerTimingHeader } from '@bugtrack/core';
import { isNodeEnv } from '@bugtrack/core/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  generateBugTrackServerTimingHeader,
  injectServerTimingHeaderValue,
} from '../../src/server/serverTimingTracePropagation';

vi.mock('@bugtrack/core', () => ({
  debug: {
    log: vi.fn(),
    warn: vi.fn(),
  },
  getTraceServerTimingHeader: vi.fn(
    () =>
      'bugtrack-trace;desc="12345678901234567890123456789012-1234567890123456-1", baggage;desc="bugtrack-environment=production,bugtrack-release=1.0.0"',
  ),
}));

vi.mock('@bugtrack/core/server', () => ({
  isNodeEnv: vi.fn(() => true),
}));

describe('serverTimingTracePropagation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isNodeEnv).mockReturnValue(true);
  });

  describe('generateBugTrackServerTimingHeader', () => {
    it('returns null in browser environments', () => {
      vi.mocked(isNodeEnv).mockReturnValueOnce(false);

      expect(generateBugTrackServerTimingHeader()).toBeNull();
    });

    it('returns null without trace data', () => {
      vi.mocked(getTraceServerTimingHeader).mockReturnValueOnce('');

      expect(generateBugTrackServerTimingHeader()).toBeNull();
    });

    it('returns the Server-Timing value of the current trace', () => {
      expect(generateBugTrackServerTimingHeader()).toBe(
        'bugtrack-trace;desc="12345678901234567890123456789012-1234567890123456-1", baggage;desc="bugtrack-environment=production,bugtrack-release=1.0.0"',
      );
    });

    it('generates header in Cloudflare environment when isNodeEnv is false', () => {
      vi.mocked(isNodeEnv).mockReturnValueOnce(false);

      const originalNavigator = globalThis.navigator;
      Object.defineProperty(globalThis, 'navigator', {
        value: { userAgent: 'Cloudflare' },
        configurable: true,
      });

      const result = generateBugTrackServerTimingHeader();
      expect(result).not.toBeNull();

      // Restore
      Object.defineProperty(globalThis, 'navigator', {
        value: originalNavigator,
        configurable: true,
      });
    });
  });

  describe('injectServerTimingHeaderValue', () => {
    it('adds Server-Timing header to response', () => {
      const mockResponse = new Response('test body', {
        status: 200,
        statusText: 'OK',
        headers: new Headers(),
      });

      const result = injectServerTimingHeaderValue(mockResponse, 'bugtrack-trace;desc="test"');

      expect(result.headers.get('Server-Timing')).toBe('bugtrack-trace;desc="test"');
      expect(result.status).toBe(200);
      expect(result.statusText).toBe('OK');
    });

    it('merges with existing Server-Timing header', () => {
      const mockResponse = new Response('test body', {
        status: 200,
        headers: new Headers({ 'Server-Timing': 'cache;dur=100' }),
      });

      const result = injectServerTimingHeaderValue(mockResponse, 'bugtrack-trace;desc="test"');

      expect(result.headers.get('Server-Timing')).toBe('cache;dur=100, bugtrack-trace;desc="test"');
    });

    it('skips injection when bugtrack-trace already exists in Server-Timing header', () => {
      const mockResponse = new Response('test body', {
        status: 200,
        headers: new Headers({
          'Server-Timing': 'bugtrack-trace;desc="existing-trace", baggage;desc="existing-baggage"',
        }),
      });

      const result = injectServerTimingHeaderValue(
        mockResponse,
        'bugtrack-trace;desc="new-trace", baggage;desc="new-baggage"',
      );

      expect(result.headers.get('Server-Timing')).toBe(
        'bugtrack-trace;desc="existing-trace", baggage;desc="existing-baggage"',
      );
    });
  });
});
