const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let magic_string = require("magic-string");
const require_svelteConfig = require("./svelteConfig.js");
magic_string = require_runtime.__toESM(magic_string);
// src/vite/injectGlobalValues.ts
const VIRTUAL_GLOBAL_VALUES_FILE = "\0bugtrack-inject-global-values-file";
/**
* @returns code that injects @param globalBugTrackValues into the global object.
*/
function getGlobalValueInjectionCode(globalBugTrackValues) {
	if (Object.keys(globalBugTrackValues).length === 0) return "";
	return `${Object.entries(globalBugTrackValues).map(([key, value]) => `globalThis["${key}"] = ${(0, _bugtrack_core.stringifyForCodeInjection)(value)};`).join("\n")}\n`;
}
/**
* Injects SvelteKit app configuration values into the server's global object
* so that the SDK can pick up the information at runtime.
*/
function makeGlobalValuesInjectionPlugin(options) {
	const { getKitConfig, getAdapterOutputDir, vercelCronsJson, debug = false } = options;
	let injectionValuesPromise;
	const getInjectionValues = () => injectionValuesPromise ?? (injectionValuesPromise = (async () => {
		const kitConfig = await getKitConfig();
		const serverHooksFile = require_svelteConfig.getHooksFileName(kitConfig, "server");
		const globalBugTrackValues = {
			...getAdapterOutputDir && { __bugtrack_sveltekit_output_dir: await getAdapterOutputDir() },
			...vercelCronsJson && { _bugtrackVercelCronsConfig: vercelCronsJson }
		};
		if (debug) console.log("[BugTrack SvelteKit] Global values:", globalBugTrackValues);
		return {
			globalBugTrackValues,
			isServerEntryFile: require_svelteConfig.makeEntryFileMatcher(kitConfig, [serverHooksFile, "src/instrumentation.server"])
		};
	})());
	return {
		name: "bugtrack-sveltekit-global-values-injection-plugin",
		configResolved: async () => {
			await getInjectionValues();
		},
		resolveId: (id, _importer, _ref) => {
			if (id === "\0bugtrack-inject-global-values-file") return {
				id: VIRTUAL_GLOBAL_VALUES_FILE,
				external: false,
				moduleSideEffects: true
			};
			return null;
		},
		load: async (id) => {
			if (id === "\0bugtrack-inject-global-values-file") {
				const { globalBugTrackValues } = await getInjectionValues();
				return { code: getGlobalValueInjectionCode(globalBugTrackValues) };
			}
			return null;
		},
		transform: async (code, id) => {
			const { isServerEntryFile } = await getInjectionValues();
			if (isServerEntryFile(id)) {
				if (debug) console.log("[Global Values Plugin] Injecting global values into", id);
				const ms = new magic_string.default(code);
				ms.append(`\n; import "${VIRTUAL_GLOBAL_VALUES_FILE}";\n`);
				return {
					code: ms.toString(),
					map: ms.generateMap({ hires: true })
				};
			}
			return null;
		}
	};
}
exports.VIRTUAL_GLOBAL_VALUES_FILE = VIRTUAL_GLOBAL_VALUES_FILE;
exports.getGlobalValueInjectionCode = getGlobalValueInjectionCode;
exports.makeGlobalValuesInjectionPlugin = makeGlobalValuesInjectionPlugin;

//# sourceMappingURL=injectGlobalValues.js.map