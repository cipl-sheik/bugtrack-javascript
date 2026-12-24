const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let path = require("path");
let node_url = require("node:url");
let _nuxt_kit = require("@nuxt/kit");
const require_buildAssets = require("../common/buildAssets.js");
const require_devMode = require("../common/devMode.js");
const require_tunnel = require("../common/tunnel.js");
const require_pageMetaTags = require("../runtime/utils/pageMetaTags.js");
let _bugtrack_server_utils_nitro = require("@bugtrack/server-utils/nitro");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/vite/utils.ts
const SERVER_API_VARIANTS = {
	nitro2: "nitro2",
	nitro3: "nitro3",
	nuxt: "nuxt"
};
/**
* Resolves the server API of the current Nuxt host. Call it once in the module setup and pass the result on.
*/
function resolveServerApi() {
	return (0, _nuxt_kit.resolveServerVariant)(SERVER_API_VARIANTS) ?? "nitro2";
}
/**
*  Find the default SDK init file for the given type (client or server).
*/
async function findDefaultSdkInitFile(type, nuxt, options) {
	return findConfigFile(`bugtrack.${type}.config`, nuxt, options);
}
/**
* Find the `bugtrack.cloudflare.config` file, whose default export returns the options of `@bugtrack/cloudflare`.
*/
async function findCloudflareOptionsFile(nuxt, options) {
	return findConfigFile("bugtrack.cloudflare.config", nuxt, options);
}
async function findConfigFile(basename, nuxt, options) {
	const relativePaths = [
		"ts",
		"js",
		"mjs",
		"cjs",
		"mts",
		"cts"
	].map((ext) => `${basename}.${ext}`);
	const layers = [...nuxt?.options._layers ?? []].reverse();
	for (const layer of layers) for (const relativePath of relativePaths) {
		const fullPath = path.resolve(layer.cwd, relativePath);
		if (fs.existsSync(fullPath)) return fullPath;
	}
	const rootDir = options?.configDir ? await (0, _nuxt_kit.resolvePath)(options.configDir, { type: "dir" }) : process.cwd();
	for (const relativePath of relativePaths) {
		const fullPath = path.resolve(rootDir, relativePath);
		if (fs.existsSync(fullPath)) return fullPath;
	}
}
const SERVER_CONFIG_FILENAME = "bugtrack.server.config";
/** Whether a resolved Nitro preset targets Cloudflare (workerd). Nitro normalizes preset names, so any `cloudflare*` spelling matches. */
function isCloudflarePreset(preset) {
	return !!preset?.replace(/-/g, "_").startsWith("cloudflare");
}
/**
*  Extracts the filename from a node command with a path.
*/
function getFilenameFromNodeStartCommand(nodeCommand) {
	const match = nodeCommand.match(/[^/\\]+\.[^/\\]+$/);
	return match ? match[0] : null;
}
const BUGTRACK_WRAPPED_ENTRY = "?bugtrack-query-wrapped-entry";
const BUGTRACK_WRAPPED_FUNCTIONS = "?bugtrack-query-wrapped-functions=";
const BUGTRACK_REEXPORTED_FUNCTIONS = "?bugtrack-query-reexported-functions=";
const QUERY_END_INDICATOR = "BUGTRACK-QUERY-END";
/**
* Strips the BugTrack query part from a path.
* Example: example/path?bugtrack-query-wrapped-entry?bugtrack-query-functions-reexport=foo,BUGTRACK-QUERY-END -> /example/path
*
* Only exported for testing.
*/
function removeBugTrackQueryFromPath(url) {
	const regex = new RegExp(`\\${BUGTRACK_WRAPPED_ENTRY}.*?\\${QUERY_END_INDICATOR}`);
	return url.replace(regex, "");
}
/**
* Extracts and sanitizes function re-export and function wrap query parameters from a query string.
* If it is a default export, it is not considered for re-exporting.
*
* Only exported for testing.
*/
function extractFunctionReexportQueryParameters(query) {
	const wrapRegex = new RegExp(`\\${BUGTRACK_WRAPPED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR}|\\${BUGTRACK_REEXPORTED_FUNCTIONS})`);
	const reexportRegex = new RegExp(`\\${BUGTRACK_REEXPORTED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR})`);
	const wrapMatch = query.match(wrapRegex);
	const reexportMatch = query.match(reexportRegex);
	return {
		wrap: wrapMatch?.[1]?.split(",").filter((param) => param !== "").map((str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) || [],
		reexport: reexportMatch?.[1]?.split(",").filter((param) => param !== "" && param !== "default").map((str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) || []
	};
}
/**
*  Constructs a comma-separated string with all functions that need to be re-exported later from the server entry.
*  It uses Rollup's `exportedBindings` to determine the functions to re-export. Functions which should be wrapped
*  (e.g. serverless handlers) are wrapped by BugTrack.
*/
function constructWrappedFunctionExportQuery(exportedBindings, entrypointWrappedFunctions, debug) {
	const functionsToExport = {
		wrap: [],
		reexport: []
	};
	Object.values(exportedBindings || {}).forEach((functions) => functions.forEach((fn) => {
		if (entrypointWrappedFunctions.includes(fn)) functionsToExport.wrap.push(fn);
		else functionsToExport.reexport.push(fn);
	}));
	if (debug && functionsToExport.wrap.length === 0) (0, _bugtrack_core.consoleSandbox)(() => console.warn("[BugTrack] No functions found to wrap. In case the server needs to export async functions other than `handler` or  `server`, consider adding the name(s) to BugTrack's build options `bugtrack.experimental_entrypointWrappedFunctions` in `nuxt.config.ts`."));
	return [functionsToExport.wrap.length ? `${BUGTRACK_WRAPPED_FUNCTIONS}${functionsToExport.wrap.join(",")}` : "", functionsToExport.reexport.length ? `${BUGTRACK_REEXPORTED_FUNCTIONS}${functionsToExport.reexport.join(",")}` : ""].join("");
}
/**
* Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
*/
function constructFunctionReExport(pathWithQuery, entryId) {
	const { wrap: wrapFunctions, reexport: reexportFunctions } = extractFunctionReexportQueryParameters(pathWithQuery);
	return wrapFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`async function ${currFunctionName}_bugtrackWrapped(...args) {\n  const res = await import(${(0, _bugtrack_core.stringifyForCodeInjection)(entryId)});\n  return res.${currFunctionName}.call(this, ...args);\n}
export { ${currFunctionName}_bugtrackWrapped as ${currFunctionName} };\n`), "").concat(reexportFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`export { ${currFunctionName} } from ${(0, _bugtrack_core.stringifyForCodeInjection)(entryId)};`), ""));
}
/**
* `load()` emits `file://` specifiers because Node's ESM loader rejects bare Windows
* paths (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), but Rollup's resolver only understands
* filesystem paths. Returns `undefined` for a malformed `file://` URL.
*
* Only exported for testing.
*/
function toResolvablePath(source) {
	if (!source.startsWith("file://")) return {
		path: source,
		wasFileUrl: false
	};
	if (source === "file://" || source === "file:///") return;
	try {
		const filePath = (0, node_url.fileURLToPath)(source);
		if (!filePath || filePath === "/" || filePath === "\\") return;
		return {
			path: filePath,
			wasFileUrl: true
		};
	} catch {
		return;
	}
}
/**
* Nitro v3 bundles every dependency by default, but `@bugtrack/server-runtime-injection` must load
* from `node_modules`: on Node versions without `Module.registerHooks` it registers its ESM loader
* hook by file, and that file does not exist next to a bundled copy. Nitro v2 already keeps
* dependencies external.
*/
function addRuntimeInjectionTraceDep(nuxt, isNitroV3) {
	if (!isNitroV3) return;
	const nitroOptions = nuxt.options.nitro;
	nitroOptions.traceDeps = [...nitroOptions.traceDeps ?? [], "@bugtrack/server-runtime-injection"];
}
/**
* Generates the module that sets the runtime flags `BugTrack.init` and the server plugins read. Import it
* before the BugTrack server config: a statement above the config import would not survive import hoisting.
*/
function addRuntimeFlagsTemplate(getPublicFilePaths = () => [], getVercelCrons = () => []) {
	return (0, _nuxt_kit.addTemplate)({
		filename: "bugtrack-runtime-flags.mjs",
		write: true,
		getContents: ({ nuxt }) => {
			const vercelCrons = getVercelCrons();
			return [
				"// Generated by @bugtrack/nuxt. Sets runtime flags before the BugTrack server config evaluates.",
				`globalThis.${require_devMode.NUXT_DEV_MODE_FLAG} = import.meta.dev === true;`,
				`globalThis.${require_devMode.NUXT_PRERENDER_FLAG} = import.meta.prerender === true;`,
				`globalThis.${require_pageMetaTags.NUXT_NITRO_PRESET_FLAG} = import.meta.preset;`,
				`globalThis.${require_tunnel.NUXT_BASE_PATH_GLOBAL} = ${(0, _bugtrack_core.stringifyForCodeInjection)(nuxt.options.app.baseURL)};`,
				`globalThis.${require_buildAssets.NUXT_BUILD_ASSETS_DIR_GLOBAL} = ${(0, _bugtrack_core.stringifyForCodeInjection)(nuxt.options.app.buildAssetsDir)};`,
				`globalThis.${require_buildAssets.NUXT_PUBLIC_FILES_GLOBAL} = ${(0, _bugtrack_core.stringifyForCodeInjection)(getPublicFilePaths())};`,
				...vercelCrons.length ? [`globalThis._bugtrackVercelCronsConfig = ${(0, _bugtrack_core.stringifyForCodeInjection)(JSON.stringify(vercelCrons))};`] : [],
				""
			].join("\n");
		}
	});
}
/**
* Adds a Rollup plugin to the Nitro server build, through the hook that the Nitro version supports.
*/
function addNitroBuildPlugin(nitro, createPlugin) {
	(0, _bugtrack_server_utils_nitro.onNitroBundlerConfig)(nitro, (bundlerConfig) => {
		if (!Array.isArray(bundlerConfig.plugins)) bundlerConfig.plugins = bundlerConfig.plugins ? [bundlerConfig.plugins] : [];
		bundlerConfig.plugins.push(createPlugin());
	});
}
exports.BUGTRACK_REEXPORTED_FUNCTIONS = BUGTRACK_REEXPORTED_FUNCTIONS;
exports.BUGTRACK_WRAPPED_ENTRY = BUGTRACK_WRAPPED_ENTRY;
exports.BUGTRACK_WRAPPED_FUNCTIONS = BUGTRACK_WRAPPED_FUNCTIONS;
exports.QUERY_END_INDICATOR = QUERY_END_INDICATOR;
exports.SERVER_CONFIG_FILENAME = SERVER_CONFIG_FILENAME;
exports.addNitroBuildPlugin = addNitroBuildPlugin;
exports.addRuntimeFlagsTemplate = addRuntimeFlagsTemplate;
exports.addRuntimeInjectionTraceDep = addRuntimeInjectionTraceDep;
exports.constructFunctionReExport = constructFunctionReExport;
exports.constructWrappedFunctionExportQuery = constructWrappedFunctionExportQuery;
exports.extractFunctionReexportQueryParameters = extractFunctionReexportQueryParameters;
exports.findCloudflareOptionsFile = findCloudflareOptionsFile;
exports.findDefaultSdkInitFile = findDefaultSdkInitFile;
exports.getFilenameFromNodeStartCommand = getFilenameFromNodeStartCommand;
exports.isCloudflarePreset = isCloudflarePreset;
exports.removeBugTrackQueryFromPath = removeBugTrackQueryFromPath;
exports.resolveServerApi = resolveServerApi;
exports.toResolvablePath = toResolvablePath;

//# sourceMappingURL=utils.js.map