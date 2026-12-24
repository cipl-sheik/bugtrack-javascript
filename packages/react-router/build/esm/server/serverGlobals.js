import { GLOBAL_OBJ } from "@bugtrack/core";
// src/server/serverGlobals.ts
const BUGTRACK_SERVER_INSTRUMENTATION_FLAG = "__bugtrackReactRouterServerInstrumentationUsed";
/**
* Mark that the React Router instrumentation API is being used on the server.
* @internal
*/
function markInstrumentationApiUsed() {
	GLOBAL_OBJ[BUGTRACK_SERVER_INSTRUMENTATION_FLAG] = true;
}
/**
* Check if React Router's instrumentation API is being used on the server.
*/
function isInstrumentationApiUsed() {
	return !!GLOBAL_OBJ[BUGTRACK_SERVER_INSTRUMENTATION_FLAG];
}
export { isInstrumentationApiUsed, markInstrumentationApiUsed };

//# sourceMappingURL=serverGlobals.js.map