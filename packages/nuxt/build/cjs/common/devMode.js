let _bugtrack_core = require("@bugtrack/core");
// src/common/devMode.ts
/** Global flag set by the generated runtime-flags module before the BugTrack server config evaluates. */
const NUXT_DEV_MODE_FLAG = "__BUGTRACK_NUXT_DEV_MODE__";
/** Global flag set by the generated runtime-flags module during a prerender build. */
const NUXT_PRERENDER_FLAG = "__BUGTRACK_NUXT_PRERENDER__";
/** Global flag set by the Nuxt server SDK after a successful `init`, to guard against a second init. */
const NUXT_SERVER_INITIALIZED_FLAG = "__BUGTRACK_NUXT_SERVER_INITIALIZED__";
/** Whether the server runs in `nuxt dev`. */
function isNuxtDevRuntime() {
	return "__BUGTRACK_NUXT_DEV_MODE__" in _bugtrack_core.GLOBAL_OBJ && _bugtrack_core.GLOBAL_OBJ["__BUGTRACK_NUXT_DEV_MODE__"] === true;
}
/** Whether the server bundle is executed by the Nitro prerenderer at build time. */
function isNuxtPrerenderRuntime() {
	return "__BUGTRACK_NUXT_PRERENDER__" in _bugtrack_core.GLOBAL_OBJ && _bugtrack_core.GLOBAL_OBJ["__BUGTRACK_NUXT_PRERENDER__"] === true;
}
/** Whether a Nuxt server SDK `init` already ran in this process. */
function isNuxtServerInitialized() {
	return "__BUGTRACK_NUXT_SERVER_INITIALIZED__" in _bugtrack_core.GLOBAL_OBJ && _bugtrack_core.GLOBAL_OBJ["__BUGTRACK_NUXT_SERVER_INITIALIZED__"] === true;
}
/** Records that the Nuxt server SDK initialized in this process. */
function markNuxtServerInitialized() {
	_bugtrack_core.GLOBAL_OBJ[NUXT_SERVER_INITIALIZED_FLAG] = true;
}
exports.NUXT_DEV_MODE_FLAG = NUXT_DEV_MODE_FLAG;
exports.NUXT_PRERENDER_FLAG = NUXT_PRERENDER_FLAG;
exports.NUXT_SERVER_INITIALIZED_FLAG = NUXT_SERVER_INITIALIZED_FLAG;
exports.isNuxtDevRuntime = isNuxtDevRuntime;
exports.isNuxtPrerenderRuntime = isNuxtPrerenderRuntime;
exports.isNuxtServerInitialized = isNuxtServerInitialized;
exports.markNuxtServerInitialized = markNuxtServerInitialized;

//# sourceMappingURL=devMode.js.map