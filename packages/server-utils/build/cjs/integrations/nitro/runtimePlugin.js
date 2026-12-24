Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_instrumentTasks = require("../../chunks/instrumentTasks.js");
// src/integrations/nitro/runtimePlugin.ts
/**
* Captures the errors of a Nitro app: the errors that reach Nitro's `error` hook, and the errors that its tasks throw.
* Also serves the managed tunnel under the app's base path. Runs in the Nitro runtime plugin of `bugtrackNitro()`;
* `@bugtrack/nitro` wires these up itself.
*
* Nitro's virtual modules only resolve when Nitro bundles the importing file, and `nitro dev` loads `node_modules`
* unbundled, so the plugin passes in the task registry from `#nitro/virtual/tasks` and the runtime config instead.
*/
function setupBugTrackNitroApp(nitroApp, tasks, runtimeConfig) {
	nitroApp.hooks.hook("error", require_instrumentTasks.captureNitroRequestError);
	require_instrumentTasks.instrumentNitroTasks(tasks);
	(0, _bugtrack_core_server.setTunnelDefaults)({ basePath: runtimeConfig?.app?.baseURL });
}
exports.setupBugTrackNitroApp = setupBugTrackNitroApp;

//# sourceMappingURL=runtimePlugin.js.map