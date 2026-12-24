import { consoleSandbox } from "@bugtrack/core";
import { FAKE_FUNCTION } from "./common.js";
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
	consoleSandbox(() => {
		console.warn("You are using feedbackIntegration() even though this bundle does not include feedback.");
	});
	return {
		name: "Feedback",
		...FEEDBACK_INTEGRATION_METHODS.reduce((acc, method) => {
			acc[method] = FAKE_FUNCTION;
			return acc;
		}, {})
	};
}, { _isShim: true });
export { feedbackIntegrationShim };

//# sourceMappingURL=Feedback.js.map