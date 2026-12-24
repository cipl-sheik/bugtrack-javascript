let _bugtrack_core = require("@bugtrack/core");
const require_common = require("./common.js");
// src/Replay.ts
const REPLAY_INTEGRATION_METHODS = [
	"start",
	"stop",
	"flush"
];
/**
* This is a shim for the Replay integration.
* It is needed in order for the CDN bundles to continue working when users add/remove replay
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function replayIntegrationShim(_options) {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using replayIntegration() even though this bundle does not include replay.");
	});
	return {
		name: "Replay",
		...REPLAY_INTEGRATION_METHODS.reduce((acc, method) => {
			acc[method] = require_common.FAKE_FUNCTION;
			return acc;
		}, {})
	};
}
exports.replayIntegrationShim = replayIntegrationShim;

//# sourceMappingURL=Replay.js.map