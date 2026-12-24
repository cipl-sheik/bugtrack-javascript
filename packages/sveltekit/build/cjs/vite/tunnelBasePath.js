const require_runtime = require("../_virtual/_rolldown/runtime.js");
let magic_string = require("magic-string");
const require_tunnel = require("../common/tunnel.js");
const require_svelteConfig = require("./svelteConfig.js");
let _bugtrack_core = require("@bugtrack/core");
magic_string = require_runtime.__toESM(magic_string);
// src/vite/tunnelBasePath.ts
const VIRTUAL_BASE_PATH_FILE = "\0bugtrack-sveltekit-tunnel-base-path";
/**
* Hands the app's `paths.base` to the client and server SDKs so `tunnel: true` works under a base path without
* the user repeating it. It's imported first in the hooks files, so it's set before any `init` they import.
*/
function makeTunnelBasePathPlugin(getKitConfig) {
	let basePath = "";
	let isEntryFile;
	return {
		name: "bugtrack-sveltekit-tunnel-base-path",
		configResolved: async () => {
			const kitConfig = await getKitConfig();
			basePath = kitConfig.paths?.base || "";
			isEntryFile = require_svelteConfig.makeEntryFileMatcher(kitConfig, [
				require_svelteConfig.getHooksFileName(kitConfig, "server"),
				require_svelteConfig.getHooksFileName(kitConfig, "client"),
				"src/instrumentation.server"
			]);
		},
		resolveId: (id) => id === VIRTUAL_BASE_PATH_FILE ? {
			id,
			moduleSideEffects: true
		} : null,
		load: (id) => id === VIRTUAL_BASE_PATH_FILE ? `globalThis[${(0, _bugtrack_core.stringifyForCodeInjection)(require_tunnel.TUNNEL_BASE_PATH_GLOBAL)}] = ${(0, _bugtrack_core.stringifyForCodeInjection)(basePath)};` : null,
		transform: (code, id) => {
			if (!basePath || !isEntryFile?.(id)) return null;
			const ms = new magic_string.default(code);
			ms.prepend(`import ${(0, _bugtrack_core.stringifyForCodeInjection)(VIRTUAL_BASE_PATH_FILE)};\n`);
			return {
				code: ms.toString(),
				map: ms.generateMap({ hires: true })
			};
		}
	};
}
exports.makeTunnelBasePathPlugin = makeTunnelBasePathPlugin;

//# sourceMappingURL=tunnelBasePath.js.map