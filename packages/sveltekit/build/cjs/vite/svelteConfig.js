const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let os = require("os");
let path = require("path");
let url = require("url");
fs = require_runtime.__toESM(fs);
os = require_runtime.__toESM(os);
path = require_runtime.__toESM(path);
url = require_runtime.__toESM(url);
// src/vite/svelteConfig.ts
/**
* Imports the svelte.config.js file and returns the config object.
* The sveltekit plugins import the config in the same way.
* See: https://github.com/sveltejs/kit/blob/master/packages/kit/src/core/config/index.js#L63
*
* Only a fallback now - the config is read from the SvelteKit Vite plugin instead, and SvelteKit 3
* removed this file entirely (see `kitConfig.ts`).
*/
async function loadSvelteConfig() {
	const configFile = path.join(process.cwd(), "svelte.config.js");
	try {
		if (!fs.existsSync(configFile)) return {};
		return (await import(`${url.pathToFileURL(configFile).href}`))?.default || {};
	} catch (e) {
		console.warn("[Source Maps Plugin] Couldn't load svelte.config.js:");
		console.log(e);
		return {};
	}
}
/**
* Reads a custom hooks directory from the SvelteKit config. In case no custom hooks
* directory is specified, the default directory is returned.
*/
function getHooksFileName(kitConfig, hookType) {
	return kitConfig.files?.hooks?.[hookType] || `src/hooks.${hookType}`;
}
/** The extensions an entry file given without one, like the hooks files, can have. */
function getEntryFileExtensions(kitConfig) {
	return [.../* @__PURE__ */ new Set([
		...kitConfig.moduleExtensions ?? [".js", ".ts"],
		".mjs",
		".mts"
	])];
}
/**
* Matches the Vite module ids of SvelteKit entry files given without an extension, like the hooks files: the file with
* one of SvelteKit's module extensions, or the `index` file of a directory by that name, which SvelteKit also accepts.
*/
function makeEntryFileMatcher(kitConfig, entryPaths) {
	const extensionPattern = getEntryFileExtensions(kitConfig).map((extension) => (0, _bugtrack_core.escapeStringForRegex)(extension.replace(/^\./, ""))).join("|");
	const pathPattern = entryPaths.map(_bugtrack_core.escapeStringForRegex).join("|");
	const entryFileRegexp = new RegExp(`/(?:${pathPattern})(?:/index)?\\.(?:${extensionPattern})$`);
	return (id) => entryFileRegexp.test(id.split("?")[0] ?? id);
}
/**
* Attempts to read a custom output directory that can be specified in the options
* of a SvelteKit adapter. If no custom output directory is specified, the default
* directory is returned.
*/
async function getAdapterOutputDir(kitConfig, adapter) {
	if (adapter === "node") return getNodeAdapterOutputDir(kitConfig);
	if (adapter === "cloudflare") return path.join(kitConfig.outDir || ".svelte-kit", "cloudflare");
	return path.join(kitConfig.outDir || ".svelte-kit", "output");
}
/**
* To get the Node adapter output directory, we have to apply a hack and call the adapter's adapt method
* with a custom adapter `Builder` that only calls the `writeClient` method.
* This method is the first method that is called with the output directory.
* Once we obtained the output directory, we throw an error to exit the adapter.
*
* see: https://github.com/sveltejs/kit/blob/master/packages/adapter-node/index.js#L17
*/
async function getNodeAdapterOutputDir(kitConfig) {
	let outputDir = "build";
	if (!kitConfig.adapter) return outputDir;
	const nodeAdapter = kitConfig.adapter;
	const adapterBuilder = {
		writeClient(dest) {
			outputDir = dest.replace(/\/client.*/, "");
			throw new Error("We got what we came for, throwing to exit the adapter");
		},
		log: { minor() {} },
		getBuildDirectory: () => "",
		rimraf: () => {},
		mkdirp: () => {},
		config: {
			paths: { base: kitConfig.paths?.base || "" },
			kit: { paths: { base: kitConfig.paths?.base || "" } }
		}
	};
	const originalCwd = process.cwd();
	let sandboxDir;
	let adaptResult;
	try {
		sandboxDir = fs.mkdtempSync(path.join(os.tmpdir(), "bugtrack-sveltekit-"));
		process.chdir(sandboxDir);
		adaptResult = nodeAdapter.adapt(adapterBuilder);
	} catch {} finally {
		if (process.cwd() !== originalCwd) process.chdir(originalCwd);
	}
	try {
		await adaptResult;
	} catch {}
	if (sandboxDir) {
		const sandboxRoot = fs.realpathSync(sandboxDir);
		if (outputDir.startsWith(`${sandboxRoot}${path.sep}`)) outputDir = path.relative(sandboxRoot, outputDir).split(path.sep).join("/");
		fs.rmSync(sandboxDir, {
			recursive: true,
			force: true
		});
	}
	return outputDir;
}
exports.getAdapterOutputDir = getAdapterOutputDir;
exports.getEntryFileExtensions = getEntryFileExtensions;
exports.getHooksFileName = getHooksFileName;
exports.loadSvelteConfig = loadSvelteConfig;
exports.makeEntryFileMatcher = makeEntryFileMatcher;

//# sourceMappingURL=svelteConfig.js.map