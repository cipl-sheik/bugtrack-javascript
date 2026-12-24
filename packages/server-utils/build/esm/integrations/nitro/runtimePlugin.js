import { setTunnelDefaults } from "@bugtrack/core/server";
import { n as captureNitroRequestError, t as instrumentNitroTasks } from "../../chunks/instrumentTasks.js";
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
	nitroApp.hooks.hook("error", captureNitroRequestError);
	instrumentNitroTasks(tasks);
	setTunnelDefaults({ basePath: runtimeConfig?.app?.baseURL });
}
export { setupBugTrackNitroApp };

//# sourceMappingURL=runtimePlugin.js.map