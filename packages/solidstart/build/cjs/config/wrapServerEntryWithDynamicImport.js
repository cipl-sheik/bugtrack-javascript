let node_path = require("node:path");
let node_url = require("node:url");
let _bugtrack_core = require("@bugtrack/core");
// src/config/wrapServerEntryWithDynamicImport.ts
/** THIS FILE IS AN UTILITY FOR NITRO-BASED PACKAGES AND SHOULD BE KEPT IN SYNC IN NUXT, SOLIDSTART, ETC. */
const BUGTRACK_WRAPPED_ENTRY = "?bugtrack-query-wrapped-entry";
const BUGTRACK_WRAPPED_FUNCTIONS = "?bugtrack-query-wrapped-functions=";
const BUGTRACK_REEXPORTED_FUNCTIONS = "?bugtrack-query-reexported-functions=";
const QUERY_END_INDICATOR = "BUGTRACK-QUERY-END";
/**
* `load()` emits `file://` specifiers because Node's ESM loader rejects bare Windows
* paths (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), but Rollup's resolver only understands
* filesystem paths. Returns `undefined` for a malformed `file://` URL.
*
* **Only exported for testing**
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
const CONFIG_EXTENSIONS = [
	".ts",
	".js",
	".mjs",
	".cjs",
	".mts",
	".cts"
];
function isServerConfigFile(sourcePath, resolvedPath, configFileName) {
	if (sourcePath === resolvedPath) return true;
	const name = (0, node_path.basename)(sourcePath);
	return name === configFileName || CONFIG_EXTENSIONS.some((ext) => name === `${configFileName}${ext}`);
}
/**
* A Rollup plugin which wraps the server entry with a dynamic `import()`. This makes it possible to initialize BugTrack first
* by using a regular `import` and load the server after that.
* This also works with serverless `handler` functions, as it re-exports the `handler`.
*
* @param config Configuration options for the Rollup Plugin
* @param config.serverConfigFileName Name of the BugTrack server config (without file extension). E.g. 'bugtrack.server.config'
* @param config.serverEntrypointFileName The server entrypoint (with file extension). Usually, this is defined by the Nitro preset and is something like 'node-server.mjs'
* @param config.resolvedServerConfigPath Resolved path of the BugTrack server config (based on `src` directory)
* @param config.entryPointWrappedFunctions Exported bindings of the server entry file, which are wrapped as async function. E.g. ['default', 'handler', 'server']
* @param config.debug Whether debug logs are enabled in the build time environment
*/
function wrapServerEntryWithDynamicImport(config) {
	const { serverConfigFileName, serverEntrypointFileName, resolvedServerConfigPath, entrypointWrappedFunctions, debug } = config;
	const resolutionIdPrefix = "\0raw";
	return {
		name: "bugtrack-wrap-server-entry-with-dynamic-import",
		async resolveId(source, importer, options) {
			const resolvable = toResolvablePath(source);
			if (!resolvable) return null;
			const { path: normalizedSource, wasFileUrl } = resolvable;
			if (isServerConfigFile(normalizedSource, resolvedServerConfigPath, serverConfigFileName)) return {
				id: normalizedSource,
				moduleSideEffects: true
			};
			if (options.isEntry && normalizedSource.includes(serverEntrypointFileName) && normalizedSource.includes(".mjs") && !normalizedSource.includes(`.mjs?bugtrack-query-wrapped-entry`)) {
				const resolution = await this.resolve(normalizedSource, importer, options);
				if (!resolution || resolution?.external) return resolution;
				const moduleInfo = await this.load(resolution);
				moduleInfo.moduleSideEffects = true;
				return resolution.id.includes(`.mjs?bugtrack-query-wrapped-entry`) ? resolution.id : `${resolutionIdPrefix}${resolution.id.concat(BUGTRACK_WRAPPED_ENTRY).concat(constructWrappedFunctionExportQuery(moduleInfo.exportedBindings, entrypointWrappedFunctions, debug)).concat(QUERY_END_INDICATOR)}`;
			}
			if (wasFileUrl) {
				const resolved = await this.resolve(normalizedSource, importer, {
					...options,
					isEntry: false
				});
				if (resolved) return resolved;
				return { id: normalizedSource };
			}
			return null;
		},
		load(id) {
			if (id.includes(`.mjs?bugtrack-query-wrapped-entry`)) {
				const entryId = removeBugTrackQueryFromPath(id).slice(4);
				const entryIdUrl = (0, node_url.pathToFileURL)(entryId).href;
				const configUrl = (0, node_url.pathToFileURL)(resolvedServerConfigPath).href;
				const reExportedFunctions = id.includes("?bugtrack-query-wrapped-functions=") || id.includes("?bugtrack-query-reexported-functions=") ? constructFunctionReExport(id, entryIdUrl) : "";
				return `import ${(0, _bugtrack_core.stringifyForCodeInjection)(configUrl)};\nimport(${(0, _bugtrack_core.stringifyForCodeInjection)(entryIdUrl)});\n${reExportedFunctions}\n`;
			}
			return null;
		}
	};
}
/**
* Strips the BugTrack query part from a path.
* Example: example/path?bugtrack-query-wrapped-entry?bugtrack-query-functions-reexport=foo,BUGTRACK-QUERY-END -> /example/path
*
* **Only exported for testing**
*/
function removeBugTrackQueryFromPath(url) {
	const regex = new RegExp(`\\${BUGTRACK_WRAPPED_ENTRY}.*?\\${QUERY_END_INDICATOR}`);
	return url.replace(regex, "");
}
/**
* Extracts and sanitizes function re-export and function wrap query parameters from a query string.
* If it is a default export, it is not considered for re-exporting.
*
* **Only exported for testing**
*/
function extractFunctionReexportQueryParameters(query) {
	const wrapRegex = new RegExp(`\\${BUGTRACK_WRAPPED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR}|\\${BUGTRACK_REEXPORTED_FUNCTIONS})`);
	const reexportRegex = new RegExp(`\\${BUGTRACK_REEXPORTED_FUNCTIONS}(.*?)(\\${QUERY_END_INDICATOR})`);
	const wrapMatch = query.match(wrapRegex);
	const reexportMatch = query.match(reexportRegex);
	return {
		wrap: wrapMatch?.[1] ? wrapMatch[1].split(",").filter((param) => param !== "").map((str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) : [],
		reexport: reexportMatch?.[1] ? reexportMatch[1].split(",").filter((param) => param !== "" && param !== "default").map((str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) : []
	};
}
/**
*  Constructs a comma-separated string with all functions that need to be re-exported later from the server entry.
*  It uses Rollup's `exportedBindings` to determine the functions to re-export. Functions which should be wrapped
*  (e.g. serverless handlers) are wrapped by BugTrack.
*
*  **Only exported for testing**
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
	if (debug && functionsToExport.wrap.length === 0) (0, _bugtrack_core.consoleSandbox)(() => console.warn("[BugTrack] No functions found to wrap. In case the server needs to export async functions other than `handler` or `server`, consider adding the name(s) to `entrypointWrappedFunctions`."));
	return [functionsToExport.wrap.length ? `${BUGTRACK_WRAPPED_FUNCTIONS}${functionsToExport.wrap.join(",")}` : "", functionsToExport.reexport.length ? `${BUGTRACK_REEXPORTED_FUNCTIONS}${functionsToExport.reexport.join(",")}` : ""].join("");
}
/**
* Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
*
* **Only exported for testing**
*/
function constructFunctionReExport(pathWithQuery, entryId) {
	const { wrap: wrapFunctions, reexport: reexportFunctions } = extractFunctionReexportQueryParameters(pathWithQuery);
	return wrapFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`async function ${currFunctionName}_bugtrackWrapped(...args) {\n  const res = await import(${(0, _bugtrack_core.stringifyForCodeInjection)(entryId)});\n  return res.${currFunctionName}.call(this, ...args);\n}
export { ${currFunctionName}_bugtrackWrapped as ${currFunctionName} };\n`), "").concat(reexportFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`export { ${currFunctionName} } from ${(0, _bugtrack_core.stringifyForCodeInjection)(entryId)};`), ""));
}
exports.BUGTRACK_REEXPORTED_FUNCTIONS = BUGTRACK_REEXPORTED_FUNCTIONS;
exports.BUGTRACK_WRAPPED_ENTRY = BUGTRACK_WRAPPED_ENTRY;
exports.BUGTRACK_WRAPPED_FUNCTIONS = BUGTRACK_WRAPPED_FUNCTIONS;
exports.QUERY_END_INDICATOR = QUERY_END_INDICATOR;
exports.constructFunctionReExport = constructFunctionReExport;
exports.constructWrappedFunctionExportQuery = constructWrappedFunctionExportQuery;
exports.extractFunctionReexportQueryParameters = extractFunctionReexportQueryParameters;
exports.removeBugTrackQueryFromPath = removeBugTrackQueryFromPath;
exports.toResolvablePath = toResolvablePath;
exports.wrapServerEntryWithDynamicImport = wrapServerEntryWithDynamicImport;

//# sourceMappingURL=wrapServerEntryWithDynamicImport.js.map