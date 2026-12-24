let _bugtrack_core = require("@bugtrack/core");
// src/utils.ts
/**
* Marks an event as unhandled by adding a span processor to the passed scope.
*/
function markEventUnhandled(scope, type) {
	scope.addEventProcessor((event) => {
		(0, _bugtrack_core.addExceptionMechanism)(event, {
			handled: false,
			type
		});
		return event;
	});
	return scope;
}
exports.markEventUnhandled = markEventUnhandled;

//# sourceMappingURL=utils.js.map