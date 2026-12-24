import { getTraceMetaTags } from '@bugtrack/core';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';
import { addBugTrackTracingMetaTags } from '../../../src/runtime/utils';

vi.mock(import('@bugtrack/core'), async importOriginal => {
  const mod = await importOriginal();
  return {
    ...mod,
    getTraceMetaTags: vi.fn(),
  };
});

describe('addBugTrackTracingMetaTags', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should add meta tags to the head array', () => {
    const mockMetaTags = [
      '<meta name="bugtrack-trace" content="12345678901234567890123456789012-1234567890123456-1"/>',
      '<meta name="baggage" content="bugtrack-environment=production"/>',
    ].join('\n');

    // return value is mocked here as return values of `getTraceMetaTags` are tested separately (in @bugtrack/core)
    (getTraceMetaTags as Mock).mockReturnValue(mockMetaTags);

    const head: string[] = [];
    addBugTrackTracingMetaTags(head);

    expect(head).toContain(mockMetaTags);
  });

  it('should handle empty meta tags', () => {
    (getTraceMetaTags as Mock).mockReturnValue('');

    const head: string[] = [];
    addBugTrackTracingMetaTags(head);

    expect(head).toHaveLength(0);
  });
});
