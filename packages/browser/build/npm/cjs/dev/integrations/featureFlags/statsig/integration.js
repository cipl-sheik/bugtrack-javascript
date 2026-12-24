let _bugtrack_core = require("@bugtrack/core");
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
const statsigIntegration = (0, _bugtrack_core.defineIntegration)(({ featureFlagClient: statsigClient }) => {
	return {
		name: "Statsig",
		setup(_client) {
			statsigClient.on("gate_evaluation", (event) => {
				(0, _bugtrack_core._INTERNAL_insertFlagToScope)(event.gate.name, event.gate.value);
				(0, _bugtrack_core._INTERNAL_addFeatureFlagToActiveSpan)(event.gate.name, event.gate.value);
			});
		},
		processEvent(event, _hint, _client) {
			return (0, _bugtrack_core._INTERNAL_copyFlagsFromScopeToEvent)(event);
		}
	};
});
exports.statsigIntegration = statsigIntegration;

//# sourceMappingURL=integration.js.map