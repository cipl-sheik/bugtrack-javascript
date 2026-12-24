import { componentTrackingPreprocessor, defaultComponentTrackingOptions } from './preprocessors';
import type { PreprocessorGroup, BugTrackPreprocessorGroup, BugTrackSvelteConfigOptions, SvelteConfig } from './types';

const defaultBugTrackOptions: BugTrackSvelteConfigOptions = {
  componentTracking: defaultComponentTrackingOptions,
};

/**
 * Add BugTrack options to the Svelte config to be exported from the user's `svelte.config.js` file.
 *
 * @param originalConfig The existing config to be exported prior to adding BugTrack
 * @param bugtrackOptions The configuration of the BugTrack-added options
 *
 * @return The wrapped and modified config to be exported
 */
export function withBugTrackConfig(
  originalConfig: SvelteConfig,
  bugtrackOptions?: BugTrackSvelteConfigOptions,
): SvelteConfig {
  const mergedOptions = {
    ...defaultBugTrackOptions,
    ...bugtrackOptions,
    componentTracking: {
      ...defaultBugTrackOptions.componentTracking,
      ...bugtrackOptions?.componentTracking,
    },
  };

  const originalPreprocessors = getOriginalPreprocessorArray(originalConfig);

  // Bail if users already added the preprocessor
  if (originalPreprocessors.find((p: PreprocessorGroup) => !!(p as BugTrackPreprocessorGroup).bugtrackId)) {
    return originalConfig;
  }

  const mergedPreprocessors = [...originalPreprocessors];
  if (mergedOptions.componentTracking.trackComponents) {
    mergedPreprocessors.unshift(componentTrackingPreprocessor(mergedOptions.componentTracking));
  }

  return {
    ...originalConfig,
    preprocess: mergedPreprocessors,
  };
}

/**
 * Standardizes the different ways the user-provided preprocessor option can be specified.
 * Users can specify an array of preprocessors, a single one or no preprocessor.
 *
 * @param originalConfig the user-provided svelte config oject
 * @return an array of preprocessors or an empty array if no preprocessors were specified
 */
function getOriginalPreprocessorArray(originalConfig: SvelteConfig): PreprocessorGroup[] {
  if (originalConfig.preprocess) {
    if (Array.isArray(originalConfig.preprocess)) {
      return originalConfig.preprocess;
    }
    return [originalConfig.preprocess];
  }
  return [];
}
