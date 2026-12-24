let _bugtrack_core = require("@bugtrack/core");
const require_common = require("./common.js");
// src/Feedback.ts
const FEEDBACK_INTEGRATION_METHODS = [
	"attachTo",
	"createForm",
	"createWidget",
	"remove"
];
/**
* This is a shim for the Feedback integration.
* It is needed in order for the CDN bundles to continue working when users add/remove feedback
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const feedbackIntegrationShim = Object.assign((_options) => {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using feedbackIntegration() even though this bundle does not include feedback.");
	});
	return {
		name: "Feedback",
		...FEEDBACK_INTEGRATION_METHODS.reduce((acc, method) => {
			acc[method] = require_common.FAKE_FUNCTION;
			return acc;
		}, {})
	};
}, { _isShim: true });
exports.feedbackIntegrationShim = feedbackIntegrationShim;

//# sourceMappingURL=Feedback.js.map