let _bugtrack_core = require("@bugtrack/core");
// src/server/serverGlobals.ts
const BUGTRACK_SERVER_INSTRUMENTATION_FLAG = "__bugtrackReactRouterServerInstrumentationUsed";
/**
* Mark that the React Router instrumentation API is being used on the server.
* @internal
*/
function markInstrumentationApiUsed() {
	_bugtrack_core.GLOBAL_OBJ[BUGTRACK_SERVER_INSTRUMENTATION_FLAG] = true;
}
/**
* Check if React Router's instrumentation API is being used on the server.
*/
function isInstrumentationApiUsed() {
	return !!_bugtrack_core.GLOBAL_OBJ[BUGTRACK_SERVER_INSTRUMENTATION_FLAG];
}
exports.isInstrumentationApiUsed = isInstrumentationApiUsed;
exports.markInstrumentationApiUsed = markInstrumentationApiUsed;

//# sourceMappingURL=serverGlobals.js.map