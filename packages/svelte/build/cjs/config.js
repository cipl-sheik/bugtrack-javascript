const require_preprocessors = require("./preprocessors.js");
// src/config.ts
const defaultBugTrackOptions = { componentTracking: require_preprocessors.defaultComponentTrackingOptions };
/**
* Add BugTrack options to the Svelte config to be exported from the user's `svelte.config.js` file.
*
* @param originalConfig The existing config to be exported prior to adding BugTrack
* @param bugtrackOptions The configuration of the BugTrack-added options
*
* @return The wrapped and modified config to be exported
*/
function withBugTrackConfig(originalConfig, bugtrackOptions) {
	const mergedOptions = {
		...defaultBugTrackOptions,
		...bugtrackOptions,
		componentTracking: {
			...defaultBugTrackOptions.componentTracking,
			...bugtrackOptions?.componentTracking
		}
	};
	const originalPreprocessors = getOriginalPreprocessorArray(originalConfig);
	if (originalPreprocessors.find((p) => !!p.bugtrackId)) return originalConfig;
	const mergedPreprocessors = [...originalPreprocessors];
	if (mergedOptions.componentTracking.trackComponents) mergedPreprocessors.unshift(require_preprocessors.componentTrackingPreprocessor(mergedOptions.componentTracking));
	return {
		...originalConfig,
		preprocess: mergedPreprocessors
	};
}
/**
* Standardizes the different ways the user-provided preprocessor option can be specified.
* Users can specify an array of preprocessors, a single one or no preprocessor.
*
* @param originalConfig the user-provided svelte config oject
* @return an array of preprocessors or an empty array if no preprocessors were specified
*/
function getOriginalPreprocessorArray(originalConfig) {
	if (originalConfig.preprocess) {
		if (Array.isArray(originalConfig.preprocess)) return originalConfig.preprocess;
		return [originalConfig.preprocess];
	}
	return [];
}
exports.withBugTrackConfig = withBugTrackConfig;

//# sourceMappingURL=config.js.map