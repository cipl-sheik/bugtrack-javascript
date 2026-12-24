import MagicString from "magic-string";
import { TUNNEL_BASE_PATH_GLOBAL } from "../common/tunnel.js";
import { getHooksFileName, makeEntryFileMatcher } from "./svelteConfig.js";
import { stringifyForCodeInjection } from "@bugtrack/core";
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
			isEntryFile = makeEntryFileMatcher(kitConfig, [
				getHooksFileName(kitConfig, "server"),
				getHooksFileName(kitConfig, "client"),
				"src/instrumentation.server"
			]);
		},
		resolveId: (id) => id === VIRTUAL_BASE_PATH_FILE ? {
			id,
			moduleSideEffects: true
		} : null,
		load: (id) => id === VIRTUAL_BASE_PATH_FILE ? `globalThis[${stringifyForCodeInjection(TUNNEL_BASE_PATH_GLOBAL)}] = ${stringifyForCodeInjection(basePath)};` : null,
		transform: (code, id) => {
			if (!basePath || !isEntryFile?.(id)) return null;
			const ms = new MagicString(code);
			ms.prepend(`import ${stringifyForCodeInjection(VIRTUAL_BASE_PATH_FILE)};\n`);
			return {
				code: ms.toString(),
				map: ms.generateMap({ hires: true })
			};
		}
	};
}
export { makeTunnelBasePathPlugin };

//# sourceMappingURL=tunnelBasePath.js.map