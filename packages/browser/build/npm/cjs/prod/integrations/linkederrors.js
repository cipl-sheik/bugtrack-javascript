let _bugtrack_core = require("@bugtrack/core");
const require_eventbuilder = require("../eventbuilder.js");
// src/integrations/linkederrors.ts
const DEFAULT_KEY = "cause";
const DEFAULT_LIMIT = 5;
const INTEGRATION_NAME = "LinkedErrors";
const _linkedErrorsIntegration = ((options = {}) => {
	const limit = options.limit || DEFAULT_LIMIT;
	const key = options.key || DEFAULT_KEY;
	return {
		name: INTEGRATION_NAME,
		preprocessEvent(event, hint, client) {
			const options = client.getOptions();
			(0, _bugtrack_core.applyAggregateErrorsToEvent)(require_eventbuilder.exceptionFromError, options.stackParser, key, limit, event, hint);
		}
	};
});
/**
* Captures the `cause` chain of an error, so the error and the errors that caused it show up together in one event.
*/
const linkedErrorsIntegration = (0, _bugtrack_core.defineIntegration)(_linkedErrorsIntegration);
exports.linkedErrorsIntegration = linkedErrorsIntegration;

//# sourceMappingURL=linkederrors.js.map