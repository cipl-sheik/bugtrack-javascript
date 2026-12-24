import { addExceptionMechanism } from "@bugtrack/core";
// src/utils.ts
/**
* Marks an event as unhandled by adding a span processor to the passed scope.
*/
function markEventUnhandled(scope, type) {
	scope.addEventProcessor((event) => {
		addExceptionMechanism(event, {
			handled: false,
			type
		});
		return event;
	});
	return scope;
}
export { markEventUnhandled };

//# sourceMappingURL=utils.js.map