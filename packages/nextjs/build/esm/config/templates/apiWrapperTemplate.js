import * as origModule from "__BUGTRACK_WRAPPING_TARGET_FILE__";
import * as BugTrack from "@bugtrack/nextjs";
export * from "__BUGTRACK_WRAPPING_TARGET_FILE__";
// src/config/templates/apiWrapperTemplate.ts
const userApiModule = origModule;
let userProvidedHandler = void 0;
if ("default" in userApiModule && typeof userApiModule.default === "function") userProvidedHandler = userApiModule.default;
else if (typeof userApiModule === "function") userProvidedHandler = userApiModule;
const origConfig = userApiModule.config || {};
const config = {
	...origConfig,
	api: {
		...origConfig.api,
		externalResolver: true
	}
};
let wrappedHandler = userProvidedHandler;
if (wrappedHandler && __VERCEL_CRONS_CONFIGURATION__) wrappedHandler = BugTrack.wrapApiHandlerWithBugTrackVercelCrons(wrappedHandler, __VERCEL_CRONS_CONFIGURATION__);
if (wrappedHandler) wrappedHandler = BugTrack.wrapApiHandlerWithBugTrack(wrappedHandler, "__ROUTE__");
var apiWrapperTemplate_default = wrappedHandler;
export { config, apiWrapperTemplate_default as default };
