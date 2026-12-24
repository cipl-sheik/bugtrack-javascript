import { describe, expect, it } from 'vitest';
import type { NextConfigObject } from '../../src/config/types';
import { maybeSetClientTraceMetadataOption } from '../../src/config/withBugTrackConfig/getFinalConfigObjectUtils';

describe('maybeSetClientTraceMetadataOption', () => {
  it('adds baggage, bugtrack-trace, bugtrack-cache-origin, and bugtrack-render-start to clientTraceMetadata on supported Next.js versions', () => {
    const config: NextConfigObject = {};
    maybeSetClientTraceMetadataOption(config, '15.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'bugtrack-trace',
      'bugtrack-cache-origin',
      'bugtrack-render-start',
    ]);
  });

  it('preserves user-provided clientTraceMetadata entries', () => {
    const config: NextConfigObject = { experimental: { clientTraceMetadata: ['my-custom-key'] } };
    maybeSetClientTraceMetadataOption(config, '15.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'bugtrack-trace',
      'bugtrack-cache-origin',
      'bugtrack-render-start',
      'my-custom-key',
    ]);
  });

  it('enables trace meta tags when Cache Components is enabled', () => {
    // The server withholds the tags while it prerenders, see `nextBugTrackPropagator.ts`.
    const config: NextConfigObject = { cacheComponents: true };
    maybeSetClientTraceMetadataOption(config, '16.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'bugtrack-trace',
      'bugtrack-cache-origin',
      'bugtrack-render-start',
    ]);
  });
});
