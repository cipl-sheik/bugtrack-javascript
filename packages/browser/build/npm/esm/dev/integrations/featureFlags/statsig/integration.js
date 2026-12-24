import { _INTERNAL_addFeatureFlagToActiveSpan, _INTERNAL_copyFlagsFromScopeToEvent, _INTERNAL_insertFlagToScope, defineIntegration } from "@bugtrack/core";
// src/integrations/featureFlags/statsig/integration.ts
/**
* BugTrack integration for capturing feature flag evaluations from the Statsig js-client SDK.
*
* See the [feature flag documentation](https://develop.bugtrack.dev/sdk/expected-features/#feature-flags) for more information.
*
* @example
* ```
* import { StatsigClient } from '@statsig/js-client';
* import * as BugTrack from '@bugtrack/browser';
*
* const statsigClient = new StatsigClient();
*
* BugTrack.init({
*   dsn: '___PUBLIC_DSN___',
*   integrations: [BugTrack.statsigIntegration({featureFlagClient: statsigClient})],
* });
*
* await statsigClient.initializeAsync();  // or statsigClient.initializeSync();
*
* const result = statsigClient.checkGate('my-feature-gate');
* BugTrack.captureException(new Error('something went wrong'));
* ```
*/
const statsigIntegration = defineIntegration(({ featureFlagClient: statsigClient }) => {
	return {
		name: "Statsig",
		setup(_client) {
			statsigClient.on("gate_evaluation", (event) => {
				_INTERNAL_insertFlagToScope(event.gate.name, event.gate.value);
				_INTERNAL_addFeatureFlagToActiveSpan(event.gate.name, event.gate.value);
			});
		},
		processEvent(event, _hint, _client) {
			return _INTERNAL_copyFlagsFromScopeToEvent(event);
		}
	};
});
export { statsigIntegration };

//# sourceMappingURL=integration.js.map