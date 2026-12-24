import { describe, expect, it } from 'vitest';
import { withBugTrackConfig } from '../src/config';
import { componentTrackingPreprocessor, FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID } from '../src/preprocessors';
import type { BugTrackPreprocessorGroup, BugTrackSvelteConfigOptions, SvelteConfig } from '../src/types';

describe('withBugTrackConfig', () => {
  it.each([
    [
      'no preprocessors specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
      },
    ],
    [
      'a single preprocessor specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
        preprocess: {},
      },
    ],
    [
      'an array of preprocessors specified',
      {
        compilerOptions: {
          enableSourcemap: true,
        },
        preprocess: [{}, {}, {}],
      },
    ],
  ])('adds our preprocessors by default to the provided svelte config with %s', (_, originalConfig: SvelteConfig) => {
    const wrappedConfig = withBugTrackConfig(originalConfig);
    const originalPreprocs = originalConfig.preprocess;
    const originalNumberOfPreprocs = originalPreprocs
      ? Array.isArray(originalPreprocs)
        ? originalPreprocs.length
        : 1
      : 0;

    expect(Array.isArray(wrappedConfig.preprocess)).toBe(true);
    expect(wrappedConfig).toEqual({ ...originalConfig, preprocess: expect.any(Array) });
    expect(wrappedConfig.preprocess).toHaveLength(originalNumberOfPreprocs + 1);
    expect((wrappedConfig.preprocess as BugTrackPreprocessorGroup[])[0]?.bugtrackId).toEqual(
      FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID,
    );
  });

  it("doesn't add BugTrack preprocessors that were already added by the users", () => {
    const bugtrackPreproc = componentTrackingPreprocessor();
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
      preprocess: bugtrackPreproc,
    };

    const wrappedConfig = withBugTrackConfig(originalConfig);

    expect(wrappedConfig).toEqual({ ...originalConfig });
  });

  it('handles multiple wraps correctly by only adding our preprocessors once', () => {
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
    };

    const wrappedConfig = withBugTrackConfig(withBugTrackConfig(withBugTrackConfig(originalConfig)));

    expect(wrappedConfig).toEqual({ ...originalConfig, preprocess: expect.any(Array) });
    expect(wrappedConfig.preprocess).toHaveLength(1);
  });

  it("doesn't add component tracking preprocessors if the feature is deactivated", () => {
    const originalConfig = {
      compilerOptions: {
        enableSourcemap: true,
      },
      preprocess: [{}],
    };

    const bugtrackOptions: BugTrackSvelteConfigOptions = { componentTracking: { trackComponents: false } };
    const wrappedConfig = withBugTrackConfig(originalConfig, bugtrackOptions);

    expect(wrappedConfig).toEqual(originalConfig);
  });
});
