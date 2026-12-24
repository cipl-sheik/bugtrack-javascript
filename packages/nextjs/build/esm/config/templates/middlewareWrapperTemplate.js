import * as origModule from "__BUGTRACK_WRAPPING_TARGET_FILE__";
import * as BugTrack from "@bugtrack/nextjs";
export * from "__BUGTRACK_WRAPPING_TARGET_FILE__";
// src/config/templates/middlewareWrapperTemplate.ts
const userApiModule = origModule;
let userProvidedNamedHandler = void 0;
let userProvidedDefaultHandler = void 0;
let userProvidedMiddleware = false;
let userProvidedProxy = false;
if ("middleware" in userApiModule && typeof userApiModule.middleware === "function") {
	userProvidedNamedHandler = userApiModule.middleware;
	userProvidedMiddleware = true;
} else if ("proxy" in userApiModule && typeof userApiModule.proxy === "function") {
	userProvidedNamedHandler = userApiModule.proxy;
	userProvidedProxy = true;
} else if ("default" in userApiModule && typeof userApiModule.default === "function") userProvidedDefaultHandler = userApiModule.default;
else if (typeof userApiModule === "function") userProvidedDefaultHandler = userApiModule;
const wrappedHandler = userProvidedNamedHandler ? BugTrack.wrapMiddlewareWithBugTrack(userProvidedNamedHandler) : void 0;
const middleware = userProvidedMiddleware ? wrappedHandler : void 0;
const proxy = userProvidedProxy ? wrappedHandler : void 0;
var middlewareWrapperTemplate_default = userProvidedDefaultHandler ? BugTrack.wrapMiddlewareWithBugTrack(userProvidedDefaultHandler) : void 0;
export { middlewareWrapperTemplate_default as default, middleware, proxy };
