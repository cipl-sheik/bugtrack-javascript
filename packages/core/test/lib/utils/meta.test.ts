import { afterEach, describe, expect, it, vi } from 'vitest';
import { getReleaseMetaTag, getTraceMetaTags } from '../../../src/utils/meta';
import * as TraceDataModule from '../../../src/utils/traceData';

describe('getTraceMetaTags', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders baggage and bugtrack-trace values to stringified Html meta tags', () => {
    vi.spyOn(TraceDataModule, 'getTraceData').mockReturnValueOnce({
      'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-1',
      baggage: 'bugtrack-environment=production',
    });

    expect(getTraceMetaTags()).toBe(
      '<meta name="bugtrack-trace" content="12345678901234567890123456789012-1234567890123456-1"/><meta name="baggage" content="bugtrack-environment=production"/>',
    );
  });

  it('renders just bugtrack-trace values to stringified Html meta tags', () => {
    vi.spyOn(TraceDataModule, 'getTraceData').mockReturnValueOnce({
      'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-1',
    });

    expect(getTraceMetaTags()).toBe(
      '<meta name="bugtrack-trace" content="12345678901234567890123456789012-1234567890123456-1"/>',
    );
  });

  it('returns an empty string if neither bugtrack-trace nor baggage values are available', () => {
    vi.spyOn(TraceDataModule, 'getTraceData').mockReturnValueOnce({});

    expect(getTraceMetaTags()).toBe('');
  });

  it('uses provided traceData instead of calling getTraceData()', () => {
    const getTraceDataSpy = vi.spyOn(TraceDataModule, 'getTraceData');

    const customTraceData = {
      'bugtrack-trace': 'ab12345678901234567890123456789012-1234567890abcdef-1',
      baggage:
        'bugtrack-environment=test,bugtrack-public_key=public12345,bugtrack-trace_id=ab12345678901234567890123456789012,bugtrack-sample_rate=0.5',
    };

    expect(getTraceMetaTags(customTraceData)).toBe(
      '<meta name="bugtrack-trace" content="ab12345678901234567890123456789012-1234567890abcdef-1"/><meta name="baggage" content="bugtrack-environment=test,bugtrack-public_key=public12345,bugtrack-trace_id=ab12345678901234567890123456789012,bugtrack-sample_rate=0.5"/>',
    );

    expect(getTraceDataSpy).not.toHaveBeenCalled();
  });
});

describe('getReleaseMetaTag', () => {
  it('renders the release as a `bugtrack-release` meta tag', () => {
    expect(getReleaseMetaTag('1.2.3')).toBe('<meta name="bugtrack-release" content="1.2.3"/>');
  });

  it('escapes the release so it cannot end the attribute or the tag', () => {
    expect(getReleaseMetaTag('a"b<c>&d')).toBe('<meta name="bugtrack-release" content="a&quot;b&lt;c&gt;&amp;d"/>');
  });
});
