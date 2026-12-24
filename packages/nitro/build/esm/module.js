import { setTunnelDefaults } from "@bugtrack/core/server";
import { setIsNitroDevServer } from "./devServer.js";
// src/module.ts
/**
* Creates the Nitro module for what only `@bugtrack/nitro` does next to the shared BugTrack Nitro module: the dev server's
* managed tunnel base path and `http.server` spans.
*/
function createNitroModule() {
	return {
		name: "bugtrack-nitro",
		setup: (nitro) => {
			if (nitro.options.dev) {
				const runner = nitro.options.devServer?.runner || process.env.NITRO_DEV_RUNNER || "node-worker";
				if (runner === "node-worker" || runner === "node-process") setIsNitroDevServer();
				const app = nitro.options.runtimeConfig.app;
				setTunnelDefaults({ basePath: app?.baseURL || nitro.options.baseURL });
			}
		}
	};
}
export { createNitroModule };

//# sourceMappingURL=module.js.map