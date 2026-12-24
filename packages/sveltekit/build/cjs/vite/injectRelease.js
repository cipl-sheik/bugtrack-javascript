const require_runtime = require("../_virtual/_rolldown/runtime.js");
let fs = require("fs");
let path = require("path");
let magic_string = require("magic-string");
const require_injectGlobalValues = require("./injectGlobalValues.js");
const require_svelteConfig = require("./svelteConfig.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
magic_string = require_runtime.__toESM(magic_string);
// src/vite/injectRelease.ts
const VIRTUAL_RELEASE_FILE = "\0bugtrack-sveltekit-release";
/**
* Gives the release to the SDKs without putting it into content-hashed client chunks: the server gets
* it via its hooks files, and `bugtrackHandle` writes it into the `<head>` of each page it renders, where
* the client SDK reads it.
*
* If the server hooks don't use `bugtrackHandle`, no page would carry the release, so the client hooks
* file gets it at build time instead, as the bundler plugin would.
*/
function makeReleaseInjectionPlugin(options) {
	const { release, getKitConfig, debug } = options;
	let setupPromise;
	const getSetup = () => setupPromise ?? (setupPromise = getKitConfig().then((kitConfig) => {
		const serverHooksFile = require_svelteConfig.getHooksFileName(kitConfig, "server");
		const usesBugTrackHandle = /\bbugtrackHandle\b/.test(readEntryFile(kitConfig, serverHooksFile) ?? "");
		if (debug && !usesBugTrackHandle) console.log(`[BugTrack SvelteKit] \`bugtrackHandle\` not found in ${serverHooksFile}. Injecting the release into the client build.`);
		return {
			usesBugTrackHandle,
			isServerEntryFile: require_svelteConfig.makeEntryFileMatcher(kitConfig, [serverHooksFile, "src/instrumentation.server"]),
			isClientHooksFile: require_svelteConfig.makeEntryFileMatcher(kitConfig, [require_svelteConfig.getHooksFileName(kitConfig, "client")])
		};
	}));
	return {
		name: "bugtrack-sveltekit-release-injection-plugin",
		apply: "build",
		resolveId: (id) => id === "\0bugtrack-sveltekit-release" ? {
			id,
			external: false,
			moduleSideEffects: true
		} : null,
		load: (id, loadOptions) => {
			if (id !== "\0bugtrack-sveltekit-release") return null;
			return require_injectGlobalValues.getGlobalValueInjectionCode(loadOptions?.ssr ? {
				BUGTRACK_RELEASE: { id: release },
				__bugtrack_sveltekit_release: release
			} : { BUGTRACK_RELEASE: { id: release } });
		},
		transform: async (code, id, transformOptions) => {
			const { usesBugTrackHandle, isServerEntryFile, isClientHooksFile } = await getSetup();
			if (!(transformOptions?.ssr ? isServerEntryFile(id) : !usesBugTrackHandle && isClientHooksFile(id))) return null;
			const ms = new magic_string.default(code);
			ms.prepend(`import "${VIRTUAL_RELEASE_FILE}";\n`);
			return {
				code: ms.toString(),
				map: ms.generateMap({ hires: true })
			};
		}
	};
}
function readEntryFile(kitConfig, entryPath) {
	const candidates = require_svelteConfig.getEntryFileExtensions(kitConfig).flatMap((extension) => [`${entryPath}${extension}`, path.join(entryPath, `index${extension}`)]);
	for (const candidate of candidates) try {
		return fs.readFileSync(path.resolve(process.cwd(), candidate), "utf-8");
	} catch {}
}
exports.VIRTUAL_RELEASE_FILE = VIRTUAL_RELEASE_FILE;
exports.makeReleaseInjectionPlugin = makeReleaseInjectionPlugin;

//# sourceMappingURL=injectRelease.js.map