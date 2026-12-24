import { addNitroPlugin, addPlugin, addPluginTemplate, addServerImports, addTemplate, addVitePlugin, createResolver, defineNuxtModule, getLayerDirectories, hasNuxtCompatibility, resolvePath, resolveServerVariant, useNuxt } from "@nuxt/kit";
import * as path$1 from "path";
import { GLOBAL_OBJ, consoleSandbox, debug, resolveExcludeTracing, resolveSourceMapsFeatures, stringifyForCodeInjection, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from "@bugtrack/core";
import * as fs$1 from "fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isStaticAssetRequest } from "@bugtrack/core/server";
import { onNitroBundlerConfig } from "@bugtrack/server-utils/nitro";
import * as fs from "node:fs";
import { existsSync } from "node:fs";
import * as path from "node:path";
import { basename } from "node:path";
import { createBugTrackBuildPluginManager, getDisabledSourcemapsOptions, globFiles, hasSourceMapUploadCredentials, readVercelCrons, resolveReleaseName } from "@bugtrack/bundler-plugins/core";
import { INSTRUMENTED_MODULE_NAMES } from "@bugtrack/server-utils/orchestrion/config";
import { bugtrackCommonJSInteropPlugin, bugtrackOrchestrionPlugin, commonJSInteropOptions } from "@bugtrack/server-utils/orchestrion/rollup";
import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { bugtrackOrchestrionPlugin as bugtrackOrchestrionPlugin$1 } from "@bugtrack/server-utils/orchestrion/vite";
// src/common/tunnel.ts
/**
* Holds `app.baseURL`. Set by the generated client config plugin (runtime value) and server runtime-flags module
* (build-time value).
*/
const NUXT_BASE_PATH_GLOBAL = "__bugtrack_nuxt_base_path";
// src/common/buildAssets.ts
/** Holds `app.buildAssetsDir`. Set by the generated client config plugin and server runtime-flags module. */
const NUXT_BUILD_ASSETS_DIR_GLOBAL = "__bugtrack_nuxt_build_assets_dir";
/** Holds `app.cdnURL`. Set by the generated client config plugin. */
const NUXT_CDN_URL_GLOBAL = "__bugtrack_nuxt_cdn_url";
/** Holds the paths of the files in `public/`, without `app.baseURL`. Set by the server runtime-flags module. */
const NUXT_PUBLIC_FILES_GLOBAL = "__bugtrack_nuxt_public_files";
const DEFAULT_BUILD_ASSETS_DIR = "/_nuxt/";
/**
* Returns `app.buildAssetsDir` with a leading and a trailing slash.
* Returns `undefined` for `/`, because there build output and routes share one path.
*/
function getNuxtBuildAssetsDir(buildAssetsDir = GLOBAL_OBJ["__bugtrack_nuxt_build_assets_dir"] ?? DEFAULT_BUILD_ASSETS_DIR) {
	const dir = joinPath(buildAssetsDir);
	return dir === "/" ? void 0 : dir;
}
/** Returns `app.baseURL` + `app.buildAssetsDir`, the path prefix of build output requests to the server. */
function getNuxtBuildAssetsPath(baseURL = GLOBAL_OBJ["__bugtrack_nuxt_base_path"] ?? "", buildAssetsDir) {
	const dir = getNuxtBuildAssetsDir(buildAssetsDir);
	return dir && joinPath(baseURL, dir);
}
function joinPath(...segments) {
	return `/${segments.join("/")}/`.replace(/\/{2,}/g, "/");
}
// src/vendor/server-template.ts
/**
* Adds a virtual file that can be used within the Nuxt Nitro server build.
* Available in NuxtKit v4, so we are porting it here.
* https://github.com/nuxt/nuxt/blob/d6df732eec1a3bd442bdb325b0335beb7e10cd64/packages/kit/src/template.ts#L55-L62
*/
function addServerTemplate(template) {
	const nuxt = useNuxt();
	if (template.filename) {
		nuxt.options.nitro.virtual = nuxt.options.nitro.virtual || {};
		nuxt.options.nitro.virtual[template.filename] = template.getContents;
	}
	return template;
}
// src/vite/databaseConfig.ts
const DATABASE_CONFIG_TEMPLATE = "#bugtrack/database-config.mjs";
/**
* Sets up the database instrumentation.
*/
function addDatabaseInstrumentation(nitro, isLegacyNitro, moduleOptions) {
	if (!nitro.experimental?.database) {
		moduleOptions?.debug && consoleSandbox(() => {
			console.log("[BugTrack] [Nitro Database Plugin]: No database configuration found. Skipping database instrumentation.");
		});
		return;
	}
	/**
	* This is a different option than the one in `experimental.database`, this configures multiple database instances.
	* keys represent database names to be passed to `useDatabase(name?)`.
	* We also use the config to populate database span attributes.
	* https://nitro.build/guide/database#configuration
	*/
	const databaseConfig = nitro.database || { default: {} };
	addServerTemplate({
		filename: DATABASE_CONFIG_TEMPLATE,
		getContents: () => getDatabaseConfigModule(databaseConfig)
	});
	if (isLegacyNitro) addNitroPlugin(createResolver(import.meta.url).resolve("./runtime/plugins/database-legacy.server"));
	else addNitroPlugin(createResolver(import.meta.url).resolve("./runtime/plugins/database.server"));
}
/**
* Leaves the databases with the given db0 connector out of the database instrumentation of this Nitro build.
*/
function skipDatabaseInstrumentation(nitro, connector) {
	if (!nitro.options.virtual[DATABASE_CONFIG_TEMPLATE]) return;
	const databaseConfig = Object.fromEntries(Object.entries(nitro.options.database ?? {}).filter(([, config]) => config.connector !== connector));
	nitro.options.virtual[DATABASE_CONFIG_TEMPLATE] = () => getDatabaseConfigModule(databaseConfig);
}
function getDatabaseConfigModule(databaseConfig) {
	return `export const databaseConfig = ${stringifyForCodeInjection(databaseConfig)};`;
}
// src/common/devMode.ts
/** Global flag set by the generated runtime-flags module before the BugTrack server config evaluates. */
const NUXT_DEV_MODE_FLAG = "__BUGTRACK_NUXT_DEV_MODE__";
/** Global flag set by the generated runtime-flags module during a prerender build. */
const NUXT_PRERENDER_FLAG = "__BUGTRACK_NUXT_PRERENDER__";
// src/runtime/utils/pageMetaTags.ts
/** Global flag set by the generated runtime-flags module to the Nitro preset of the server build. */
const NUXT_NITRO_PRESET_FLAG = "__BUGTRACK_NUXT_NITRO_PRESET__";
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
	return resolveServerVariant(SERVER_API_VARIANTS) ?? "nitro2";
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
		const fullPath = path$1.resolve(layer.cwd, relativePath);
		if (fs$1.existsSync(fullPath)) return fullPath;
	}
	const rootDir = options?.configDir ? await resolvePath(options.configDir, { type: "dir" }) : process.cwd();
	for (const relativePath of relativePaths) {
		const fullPath = path$1.resolve(rootDir, relativePath);
		if (fs$1.existsSync(fullPath)) return fullPath;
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
	if (debug && functionsToExport.wrap.length === 0) consoleSandbox(() => console.warn("[BugTrack] No functions found to wrap. In case the server needs to export async functions other than `handler` or  `server`, consider adding the name(s) to BugTrack's build options `bugtrack.experimental_entrypointWrappedFunctions` in `nuxt.config.ts`."));
	return [functionsToExport.wrap.length ? `${BUGTRACK_WRAPPED_FUNCTIONS}${functionsToExport.wrap.join(",")}` : "", functionsToExport.reexport.length ? `${BUGTRACK_REEXPORTED_FUNCTIONS}${functionsToExport.reexport.join(",")}` : ""].join("");
}
/**
* Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
*/
function constructFunctionReExport(pathWithQuery, entryId) {
	const { wrap: wrapFunctions, reexport: reexportFunctions } = extractFunctionReexportQueryParameters(pathWithQuery);
	return wrapFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`async function ${currFunctionName}_bugtrackWrapped(...args) {\n  const res = await import(${stringifyForCodeInjection(entryId)});\n  return res.${currFunctionName}.call(this, ...args);\n}
export { ${currFunctionName}_bugtrackWrapped as ${currFunctionName} };\n`), "").concat(reexportFunctions.reduce((functionsCode, currFunctionName) => functionsCode.concat(`export { ${currFunctionName} } from ${stringifyForCodeInjection(entryId)};`), ""));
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
		const filePath = fileURLToPath(source);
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
	return addTemplate({
		filename: "bugtrack-runtime-flags.mjs",
		write: true,
		getContents: ({ nuxt }) => {
			const vercelCrons = getVercelCrons();
			return [
				"// Generated by @bugtrack/nuxt. Sets runtime flags before the BugTrack server config evaluates.",
				`globalThis.${NUXT_DEV_MODE_FLAG} = import.meta.dev === true;`,
				`globalThis.${NUXT_PRERENDER_FLAG} = import.meta.prerender === true;`,
				`globalThis.${NUXT_NITRO_PRESET_FLAG} = import.meta.preset;`,
				`globalThis.${NUXT_BASE_PATH_GLOBAL} = ${stringifyForCodeInjection(nuxt.options.app.baseURL)};`,
				`globalThis.${NUXT_BUILD_ASSETS_DIR_GLOBAL} = ${stringifyForCodeInjection(nuxt.options.app.buildAssetsDir)};`,
				`globalThis.${NUXT_PUBLIC_FILES_GLOBAL} = ${stringifyForCodeInjection(getPublicFilePaths())};`,
				...vercelCrons.length ? [`globalThis._bugtrackVercelCronsConfig = ${stringifyForCodeInjection(JSON.stringify(vercelCrons))};`] : [],
				""
			].join("\n");
		}
	});
}
/**
* Adds a Rollup plugin to the Nitro server build, through the hook that the Nitro version supports.
*/
function addNitroBuildPlugin(nitro, createPlugin) {
	onNitroBundlerConfig(nitro, (bundlerConfig) => {
		if (!Array.isArray(bundlerConfig.plugins)) bundlerConfig.plugins = bundlerConfig.plugins ? [bundlerConfig.plugins] : [];
		bundlerConfig.plugins.push(createPlugin());
	});
}
// src/vite/cloudflare.ts
const WRAPPED_ENTRY_ID = "\0bugtrack-cloudflare-entry";
const ORIGINAL_ENTRY_QUERY = "?bugtrack-cloudflare-original";
const NITRO_DURABLE_OBJECT = "$DurableObject";
function normalizePath$1(path) {
	return path.replace(/\\/g, "/");
}
/**
* On a Cloudflare preset, wraps the Nitro Worker entry with `withBugTrack` of `@bugtrack/cloudflare`, which gets its
* options from the default export of `optionsFile`, and names the transaction of each request. It also wraps the
* Durable Object that Nitro exports with `instrumentDurableObjectWithBugTrack`, and turns off a
* `bugtrackCloudflareNitroPlugin` of the app. It does nothing in dev and on the `cloudflare-worker` preset.
*/
function setupCloudflareEntry(nuxt, optionsFile) {
	nuxt.hook("nitro:init", (nitro) => {
		var _nitro$options;
		if (nuxt.options._prepare || nitro.options.dev || !isCloudflarePreset(nitro.options.preset)) return;
		if (nitro.options.preset.replace(/-/g, "_") === "cloudflare_worker") {
			consoleSandbox(() => {
				console.warn("[BugTrack] The Worker of the `cloudflare-worker` preset has no default export, so BugTrack cannot wrap it with `withBugTrack`. Use the `cloudflare-module` preset to set up the SDK from `bugtrack.cloudflare.config.ts`.");
			});
			return;
		}
		(_nitro$options = nitro.options).rollupConfig ?? (_nitro$options.rollupConfig = { output: {} });
		if (nitro.options.rollupConfig.plugins === null || nitro.options.rollupConfig.plugins === void 0) nitro.options.rollupConfig.plugins = [];
		else if (!Array.isArray(nitro.options.rollupConfig.plugins)) nitro.options.rollupConfig.plugins = [nitro.options.rollupConfig.plugins];
		const { baseURL, buildAssetsDir } = nuxt.options.app;
		nitro.options.rollupConfig.plugins.push(wrapCloudflareEntryWithBugTrack(nitro.options.entry, optionsFile, getNuxtBuildAssetsPath(baseURL, buildAssetsDir)));
		const entryPlugin = createResolver(import.meta.url).resolve("./runtime/plugins/cloudflare-entry.server");
		nitro.options.plugins.unshift(entryPlugin);
		nitro.hooks.hook("prerender:config", (prerenderConfig) => {
			prerenderConfig.plugins = [entryPlugin, ...prerenderConfig.plugins ?? []];
		});
		skipDatabaseInstrumentation(nitro, "cloudflare-d1");
	});
}
/**
* A Rollup plugin that replaces the Nitro Worker entry with a module that exports its default export and its
* `$DurableObject` export wrapped by `runtime/utils/wrapCloudflareEntry`, with the options that `optionsFile`
* returns, and all its other exports unchanged. `buildAssetsPath` is the path of the build output that the SDK ignores.
*
* Only exported for testing.
*/
function wrapCloudflareEntryWithBugTrack(entry, optionsFile, buildAssetsPath) {
	let hasDurableObject = false;
	let hasDefaultExport = true;
	const wrapperModule = createResolver(import.meta.url).resolve("./runtime/utils/wrapCloudflareEntry");
	function getWrappedEntryCode(originalEntry) {
		const lines = [
			`import { wrapNitroCloudflareEntryWithBugTrack } from ${stringifyForCodeInjection(wrapperModule)};`,
			`import userOptions from ${stringifyForCodeInjection(optionsFile)};`,
			`import handler from ${stringifyForCodeInjection(originalEntry)};`,
			`export * from ${stringifyForCodeInjection(originalEntry)};`,
			`export default wrapNitroCloudflareEntryWithBugTrack(userOptions, handler, ${buildAssetsPath ? stringifyForCodeInjection(buildAssetsPath) : "undefined"});`
		];
		if (hasDurableObject) lines.push(`import { wrapNitroDurableObjectWithBugTrack } from ${stringifyForCodeInjection(wrapperModule)};`, `import { ${NITRO_DURABLE_OBJECT} as NitroDurableObject } from ${stringifyForCodeInjection(originalEntry)};`, `export const ${NITRO_DURABLE_OBJECT} = wrapNitroDurableObjectWithBugTrack(userOptions, NitroDurableObject);`);
		return lines.join("\n");
	}
	return {
		name: "bugtrack-nuxt-cloudflare-entry",
		async resolveId(source, importer, options) {
			if (!options.isEntry || normalizePath$1(source) !== normalizePath$1(entry)) return null;
			const resolution = await this.resolve(source, importer, {
				...options,
				skipSelf: true
			});
			if (!resolution || resolution.external) return null;
			const moduleInfo = await this.load(resolution);
			if (!moduleInfo.exports?.includes("default")) {
				hasDefaultExport = false;
				this.warn(`[BugTrack] The Nitro entry has no default export, so BugTrack cannot wrap it with \`withBugTrack\`.`);
				return null;
			}
			hasDurableObject = moduleInfo.exports.includes(NITRO_DURABLE_OBJECT);
			return WRAPPED_ENTRY_ID;
		},
		load(id) {
			return id === WRAPPED_ENTRY_ID ? getWrappedEntryCode(entry) : null;
		},
		transform(code, id) {
			if (!hasDefaultExport || !this.getModuleInfo(id)?.isEntry || normalizePath$1(id).replace(JS_EXTENSION_REGEX, "") !== normalizePath$1(entry).replace(JS_EXTENSION_REGEX, "")) return null;
			const exportedNames = getExportedNames(this.parse(code).body);
			if (!exportedNames.has("default")) {
				this.warn(`[BugTrack] The Nitro entry has no default export, so BugTrack cannot wrap it with \`withBugTrack\`.`);
				return null;
			}
			hasDurableObject = exportedNames.has(NITRO_DURABLE_OBJECT);
			return {
				code: getWrappedEntryCode(`${id}${ORIGINAL_ENTRY_QUERY}`),
				map: { mappings: "" }
			};
		}
	};
}
const JS_EXTENSION_REGEX = /\.[cm]?[jt]s$/;
function getExportedNames(programBody) {
	const names = /* @__PURE__ */ new Set();
	for (const node of programBody) if (node.type === "ExportDefaultDeclaration") names.add("default");
	else if (node.type === "ExportNamedDeclaration") {
		names.add(node.declaration?.id?.name);
		node.declaration?.declarations?.forEach((declaration) => names.add(declaration.id?.name));
		node.specifiers?.forEach((specifier) => names.add(specifier.exported?.name ?? specifier.exported?.value));
	}
	return names;
}
// src/vite/publicFiles.ts
/** Returns the paths of the files Nitro serves from its public asset dirs, without the client build. */
function getNitroPublicFilePaths(nitro, nuxt) {
	const clientBuildDir = path.resolve(nuxt.options.buildDir, "dist/client");
	return getPublicFilePaths(nitro.options.publicAssets.filter((asset) => !isInDirectory$1(path.resolve(asset.dir), clientBuildDir)), nuxt.options.app.baseURL);
}
/** Returns the paths of the files in the `public/` dirs of all layers, which the Vite server serves. */
function getLayerPublicFilePaths(nuxt) {
	return getPublicFilePaths(getLayerDirectories(nuxt).map((dirs) => ({ dir: dirs.public })), nuxt.options.app.baseURL);
}
/**
* Returns the URL paths of the files, without `app.baseURL`. Skips files the HTTP integration already ignores,
* so the user's `ignoreStaticAssets` option still applies to them.
*/
function getPublicFilePaths(publicDirs, baseURL) {
	return publicDirs.flatMap(({ dir, baseURL: dirURL }) => listFiles(path.resolve(dir)).map((file) => path.posix.join("/", dirURL ?? "", toUrlPath(path.relative(path.resolve(dir), file))))).filter((urlPath) => !isStaticAssetRequest(path.posix.join("/", baseURL, urlPath)));
}
/**
* Percent-encodes the file path the way a browser encodes the request path, because spans store the encoded path.
* `%`, `#` and `?` are part of the file name, so they are escaped before URL parsing.
*/
function toUrlPath(relativeFilePath) {
	const filePath = relativeFilePath.split(path.sep).join("/").replace(/[%#?]/g, encodeURIComponent);
	return new URL(filePath, "http://localhost/").pathname;
}
function listFiles(dir) {
	if (!fs.existsSync(dir)) return [];
	return fs.readdirSync(dir, {
		recursive: true,
		withFileTypes: true
	}).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}
/** Also true for the dir itself. */
function isInDirectory$1(file, dir) {
	const relativePath = path.relative(dir, file);
	return relativePath !== ".." && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath);
}
// src/vite/vercelCrons.ts
/** Returns the cron jobs of `vercel.json` and of the Nitro config when the build runs on Vercel. */
function collectVercelCrons(rootDir, nitroOptions) {
	if (!process.env.VERCEL) return [];
	return [...readVercelCrons(rootDir), ...getNitroVercelCrons(nitroOptions)];
}
/** The Vercel preset of Nitro writes these cron jobs to `.vercel/output/config.json`, not to `vercel.json`. */
function getNitroVercelCrons(nitroOptions) {
	const crons = nitroOptions.vercel?.config?.crons;
	return Array.isArray(crons) ? crons : [];
}
// src/vite/addServerConfig.ts
const CONFIG_EXTENSIONS = [
	".ts",
	".js",
	".mjs",
	".cjs",
	".mts",
	".cts"
];
function isServerConfigFile(sourcePath, resolvedPath) {
	if (sourcePath === resolvedPath) return true;
	const name = basename(sourcePath);
	return name === "bugtrack.server.config" || CONFIG_EXTENSIONS.some((ext) => name === `bugtrack.server.config${ext}`);
}
/**
*  Adds the `bugtrack.server.config.ts` file as `bugtrack.server.config.mjs` to the `.output` directory to be able to reference this file in the node --import option.
*
*  By adding a Rollup plugin to the Nitro Rollup options, the BugTrack server config is transpiled and emitted to the server build.
*/
function addServerConfigToBuild(moduleOptions, nitro, serverConfigFile) {
	addNitroBuildPlugin(nitro, () => injectServerConfigPlugin(nitro, serverConfigFile, moduleOptions.debug));
}
/**
*  Adds the BugTrack server config import at the top of the server entry file to load the SDK on the server.
*  This is necessary for environments where modifying the node option `--import` is not possible.
*  However, only limited tracing instrumentation is supported when doing this.
*/
function addBugTrackTopImport(moduleOptions, nitro) {
	nitro.hooks.hook("close", async () => {
		const fileNameFromCommand = nitro.options.commands.preview && getFilenameFromNodeStartCommand(nitro.options.commands.preview);
		const entryFileName = fileNameFromCommand ? fileNameFromCommand : typeof nitro.options.rollupConfig?.output.entryFileNames === "string" ? nitro.options.rollupConfig?.output.entryFileNames : ["netlify"].includes(nitro.options.preset) ? "server.mjs" : "index.mjs";
		const entryFilePath = createResolver(nitro.options.output.serverDir).resolve(entryFileName);
		try {
			fs$1.readFile(entryFilePath, "utf8", (err, data) => {
				const updatedContent = `import './${SERVER_CONFIG_FILENAME}.mjs';\n${data}`;
				fs$1.writeFile(entryFilePath, updatedContent, "utf8", () => {
					if (moduleOptions.debug) console.log(`[BugTrack] Successfully added the BugTrack import to the server entry file "\`${entryFilePath}\`"`);
				});
			});
		} catch (err) {
			if (moduleOptions.debug) console.warn(`[BugTrack] An error occurred when trying to add the BugTrack import to the server entry file "\`${entryFilePath}\`":`, err);
		}
	});
}
/**
* Registers a Nitro plugin that statically imports the BugTrack server config, so the SDK initializes
* at server startup without a `node --import` preload.
*
* On a Cloudflare preset, it removes the plugin again. It warns then only when the app has no
* `bugtrack.cloudflare.config` file (`hasCloudflareOptionsFile`), because an app with both files can build for Node and
* for Cloudflare.
*/
function addServerConfigPlugin(nuxt, serverConfigFile, isLegacyNitro, hasCloudflareOptionsFile, monitorVercelCrons = false) {
	const configPath = createResolver(nuxt.options.rootDir).resolve(serverConfigFile);
	let publicFilePaths = [];
	let nitroOptions;
	nuxt.hook("nitro:init", (nitro) => {
		publicFilePaths = getNitroPublicFilePaths(nitro, nuxt);
		nitroOptions = nitro.options;
	});
	const runtimeFlagsTemplate = addRuntimeFlagsTemplate(() => publicFilePaths, () => monitorVercelCrons && nitroOptions ? collectVercelCrons(nuxt.options.rootDir, nitroOptions) : []);
	const configPluginTemplate = addTemplate({
		filename: "bugtrack-server-config-plugin.mjs",
		write: true,
		getContents: () => `import ${stringifyForCodeInjection(runtimeFlagsTemplate.dst)};\nimport ${stringifyForCodeInjection(configPath)};\nexport default () => {};\n`
	});
	addNitroPlugin(configPluginTemplate.dst);
	if (isLegacyNitro) nuxt.options.nitro.moduleSideEffects = [
		...nuxt.options.nitro.moduleSideEffects ?? [],
		configPath,
		runtimeFlagsTemplate.dst
	];
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (isCloudflarePreset(nitroConfig.preset)) {
			nitroConfig.plugins = (nitroConfig.plugins ?? []).filter((plugin) => plugin !== configPluginTemplate.dst);
			return;
		}
		const plugins = nitroConfig.plugins ?? [];
		nitroConfig.plugins = [configPluginTemplate.dst, ...plugins.filter((plugin) => plugin !== configPluginTemplate.dst)];
		if (isLegacyNitro) {
			const externals = nitroConfig.externals ?? (nitroConfig.externals = {});
			const inline = externals.inline;
			externals.inline = [
				...Array.isArray(inline) ? inline : inline ? [inline] : [],
				configPath,
				configPluginTemplate.dst,
				runtimeFlagsTemplate.dst
			];
		}
	});
	nuxt.hook("nitro:init", (nitro) => {
		if (nuxt.options._prepare || !isCloudflarePreset(nitro.options.preset)) return;
		nitro.options.plugins = (nitro.options.plugins ?? []).filter((plugin) => plugin !== configPluginTemplate.dst);
		if (hasCloudflareOptionsFile) return;
		consoleSandbox(() => {
			console.warn(`[BugTrack] Found \`${basename(configPath)}\`, but the Nitro preset targets Cloudflare, where this file is not used. Set up the SDK in \`bugtrack.cloudflare.config.ts\` instead: https://docs.bugtrack.io/platforms/javascript/guides/nuxt/install/cloudflare-workers/`);
		});
	});
}
/**
* Writes a shim to the former `--import` config path, so existing `node --import` start commands
* keep working now that the config is bundled into the server build.
*/
function addServerConfigShimWithWarning(nitro) {
	nitro.hooks.hook("close", async () => {
		if (nitro.options.dev || nitro.options.preset === "nitro-prerender" || isCloudflarePreset(nitro.options.preset)) return;
		const shimPath = createResolver(nitro.options.output.serverDir).resolve(`${SERVER_CONFIG_FILENAME}.mjs`);
		const contents = [
			"// Generated by @bugtrack/nuxt.",
			"// The BugTrack server config is bundled into the server build and initializes automatically.",
			"// This file only keeps existing `node --import ./.output/server/bugtrack.server.config.mjs` commands working.",
			"console.warn('[BugTrack] The `--import` flag for the BugTrack server config is no longer needed and should be removed.');",
			""
		].join("\n");
		try {
			await fs$1.promises.writeFile(shimPath, contents, "utf8");
		} catch (error) {
			consoleSandbox(() => {
				console.warn(`[BugTrack] Could not write the \`--import\` compatibility shim to ${shimPath}`, error);
			});
		}
	});
}
/**
* This function modifies the Rollup configuration to include a plugin that wraps the entry file with a dynamic import (`import()`)
* and adds the BugTrack server config with the static `import` declaration.
*
* With this, the BugTrack server config can be loaded before all other modules of the application.
* See: https://nodejs.org/api/module.html#enabling
*/
function addDynamicImportEntryFileWrapper(nitro, serverConfigFile, moduleOptions) {
	if (!nitro.options.rollupConfig) nitro.options.rollupConfig = { output: {} };
	if (nitro.options.rollupConfig?.plugins === null || nitro.options.rollupConfig?.plugins === void 0) nitro.options.rollupConfig.plugins = [];
	else if (!Array.isArray(nitro.options.rollupConfig.plugins)) nitro.options.rollupConfig.plugins = [nitro.options.rollupConfig.plugins];
	nitro.options.rollupConfig.plugins.push(wrapEntryWithDynamicImport({
		resolvedBugTrackConfigPath: createResolver(nitro.options.rootDir).resolve(serverConfigFile),
		experimental_entrypointWrappedFunctions: moduleOptions.experimental_entrypointWrappedFunctions
	}));
}
/**
* Rollup plugin to include the BugTrack server configuration file to the server build output.
*/
function injectServerConfigPlugin(nitro, serverConfigFile, isDebug) {
	const filePrefix = "\0virtual:bugtrack-server-config:";
	return {
		name: "rollup-plugin-inject-bugtrack-server-config",
		buildStart() {
			const configPath = createResolver(nitro.options.rootDir).resolve(serverConfigFile);
			if (!existsSync(configPath)) {
				if (isDebug) debug.log(`[BugTrack] BugTrack server config file not found: ${configPath}`);
				return;
			}
			this.emitFile({
				type: "chunk",
				id: `${filePrefix}${serverConfigFile}`,
				fileName: `${SERVER_CONFIG_FILENAME}.mjs`
			});
		},
		resolveId(source) {
			if (source.startsWith(filePrefix)) {
				const originalFilePath = source.replace(filePrefix, "");
				return { id: createResolver(nitro.options.rootDir).resolve(originalFilePath) };
			}
			return null;
		}
	};
}
/**
* A Rollup plugin which wraps the server entry with a dynamic `import()`. This makes it possible to initialize BugTrack first
* by using a regular `import` and load the server after that.
* This also works with serverless `handler` functions, as it re-exports the `handler`.
*
* Only exported for testing.
*/
function wrapEntryWithDynamicImport({ resolvedBugTrackConfigPath, experimental_entrypointWrappedFunctions, debug }) {
	const resolutionIdPrefix = "\0raw";
	return {
		name: "bugtrack-wrap-entry-with-dynamic-import",
		async resolveId(source, importer, options) {
			const resolvable = toResolvablePath(source);
			if (!resolvable) return null;
			const { path: normalizedSource, wasFileUrl } = resolvable;
			if (isServerConfigFile(normalizedSource, resolvedBugTrackConfigPath)) return {
				id: normalizedSource,
				moduleSideEffects: true
			};
			if (options.isEntry && normalizedSource.includes(".mjs") && !normalizedSource.includes(`.mjs?bugtrack-query-wrapped-entry`)) {
				const resolution = await this.resolve(normalizedSource, importer, options);
				if (!resolution || resolution?.external) return resolution;
				const moduleInfo = await this.load(resolution);
				moduleInfo.moduleSideEffects = true;
				return resolution.id.includes(`.mjs?bugtrack-query-wrapped-entry`) ? resolution.id : `${resolutionIdPrefix}${resolution.id.concat(BUGTRACK_WRAPPED_ENTRY).concat(constructWrappedFunctionExportQuery(moduleInfo.exportedBindings, experimental_entrypointWrappedFunctions, debug)).concat(QUERY_END_INDICATOR)}`;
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
				const entryIdUrl = pathToFileURL(entryId).href;
				const configUrl = pathToFileURL(resolvedBugTrackConfigPath).href;
				const reExportedFunctions = id.includes("?bugtrack-query-wrapped-functions=") || id.includes("?bugtrack-query-reexported-functions=") ? constructFunctionReExport(id, entryIdUrl) : "";
				return `import ${stringifyForCodeInjection(configUrl)};\nimport(${stringifyForCodeInjection(entryIdUrl)});\n${reExportedFunctions}\n`;
			}
			return null;
		}
	};
}
// src/vite/middlewareConfig.ts
/**
* Adds a server import for the middleware instrumentation.
*/
function addMiddlewareImports() {
	addServerImports([{
		name: "wrapMiddlewareHandlerWithBugTrack",
		from: createResolver(import.meta.url).resolve("./runtime/hooks/wrapMiddlewareHandler")
	}]);
}
/**
* Adds middleware instrumentation to the Nitro build.
*
* @param nitro Nitro instance
* @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
*/
function addMiddlewareInstrumentation(nitro, isNitroV3) {
	addNitroBuildPlugin(nitro, () => middlewareInstrumentationPlugin(nitro, isNitroV3));
}
/**
* Creates a rollup plugin for the middleware instrumentation by transforming the middleware code.
*
* @param nitro Nitro instance
* @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
* @returns The rollup plugin for the middleware instrumentation.
*/
function middlewareInstrumentationPlugin(nitro, isNitroV3) {
	const middlewareFiles = /* @__PURE__ */ new Set();
	const wrapperModule = isNitroV3 ? "#imports/server" : "#imports";
	return {
		name: "bugtrack-nuxt-middleware-instrumentation",
		buildStart() {
			nitro.scannedHandlers?.forEach(({ middleware, handler }) => {
				if (middleware && handler) middlewareFiles.add(handler);
			});
		},
		transform(code, id) {
			if (middlewareFiles.has(id)) return {
				code: wrapMiddlewareCode(code, path$1.basename(id), wrapperModule),
				map: null
			};
			return null;
		}
	};
}
/**
* Wraps the middleware user code to instrument it.
*
* @param originalCode The original user code of the middleware.
* @param fileName The name of the middleware file, used for the span name and logging.
* @param wrapperModule Import specifier resolving to `wrapMiddlewareHandlerWithBugTrack`.
*
* @returns The wrapped user code of the middleware.
*/
function wrapMiddlewareCode(originalCode, fileName, wrapperModule) {
	const cleanFileName = fileName.replace(/\.(ts|js|mjs|mts|cts)$/, "");
	return `
import { wrapMiddlewareHandlerWithBugTrack } from '${wrapperModule}';

function defineInstrumentedEventHandler(handlerOrObject) {
  return defineEventHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

function instrumentedEventHandler(handlerOrObject) {
  return eventHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

function defineInstrumentedHandler(handlerOrObject) {
  return defineHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

${originalCode.replace(/defineEventHandler\(/g, "defineInstrumentedEventHandler(").replace(/eventHandler\(/g, "instrumentedEventHandler(").replace(/defineHandler\(/g, "defineInstrumentedHandler(")}
`;
}
// src/vite/storageConfig.ts
const NITRO_CACHE_VIRTUAL_MODULE_ID = "#nitro/virtual/cache";
const CREATE_CACHE_STORAGE_EXPORT = "export const createCacheStorage =";
/**
* Prepares the storage config export to be used in the runtime storage instrumentation.
*/
function addStorageInstrumentation(nuxt, isLegacyNitro) {
	const moduleDirResolver = createResolver(import.meta.url);
	const userStorageMounts = Object.keys(nuxt.options.nitro.storage || {});
	addServerTemplate({
		filename: "#bugtrack/storage-config.mjs",
		getContents: () => {
			return `export const userStorageMounts = ${stringifyForCodeInjection(userStorageMounts)};`;
		}
	});
	if (isLegacyNitro) addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/storage-legacy.server"));
	else addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/storage.server"));
}
/**
* Instruments the storage behind Nitro v3's cached functions and handlers.
*
* Nitro v3 creates that storage in the `#nitro/virtual/cache` module, which is generated at build time and
* can't be reached at runtime, so the module's `createCacheStorage` export is wrapped while bundling.
*/
function addCacheStorageInstrumentation(nitro) {
	addNitroBuildPlugin(nitro, () => cacheStorageInstrumentationPlugin(nitro));
}
function cacheStorageInstrumentationPlugin(nitro) {
	const instrumentStoragePath = createResolver(import.meta.url).resolve("./runtime/utils/instrumentStorage");
	return {
		name: "bugtrack-nuxt-cache-storage-instrumentation",
		transform(code, id) {
			if (id !== NITRO_CACHE_VIRTUAL_MODULE_ID || !code.includes(CREATE_CACHE_STORAGE_EXPORT)) return null;
			const driverName = nitro.options.cache?.driver ?? "memory";
			return {
				code: `import { instrumentCacheStorage } from ${JSON.stringify(instrumentStoragePath)};
${code.replace(CREATE_CACHE_STORAGE_EXPORT, "const createUninstrumentedCacheStorage =")}
export const createCacheStorage = () => instrumentCacheStorage(createUninstrumentedCacheStorage(), ${JSON.stringify(driverName)});
`,
				map: null
			};
		}
	};
}
// src/vite/nitroServer.ts
/**
* Sets up the server SDK on the Nitro side: the server config plugin, the server plugins, and the
* middleware, storage and database instrumentation.
*
* Without a `serverConfigFile` (on Cloudflare, `withBugTrack` initializes the SDK), it sets up everything except the
* server config.
*/
function setupNitroServer(nuxt, serverApi, serverConfigFile, moduleOptions, hasCloudflareOptionsFile) {
	const isNitroV3 = serverApi === "nitro3";
	const moduleDirResolver = createResolver(import.meta.url);
	const injectMode = moduleOptions.autoInjectServerBugTrack;
	const deprecatedInjectMode = injectMode === "top-level-import" || injectMode === "experimental_dynamic-import" ? injectMode : void 0;
	if (serverConfigFile && !deprecatedInjectMode) addServerConfigPlugin(nuxt, serverConfigFile, !isNitroV3, hasCloudflareOptionsFile, moduleOptions._experimental?.vercelCronsMonitoring);
	if (isNitroV3) {
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/handler.server"));
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/update-route-name.server"));
	} else {
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/handler-legacy.server"));
		addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/update-route-name-legacy.server"));
	}
	addTunnelPlugin(serverApi);
	addNitroPlugin(moduleDirResolver.resolve("./runtime/plugins/bugtrack.server"));
	addMiddlewareImports();
	addStorageInstrumentation(nuxt, !isNitroV3);
	addDatabaseInstrumentation(nuxt.options.nitro, !isNitroV3, moduleOptions);
	addRuntimeInjectionTraceDep(nuxt, isNitroV3);
	nuxt.hooks.hook("nitro:init", (nitro) => {
		if (nuxt.options?._prepare) return;
		addMiddlewareInstrumentation(nitro, isNitroV3);
		if (isNitroV3) addCacheStorageInstrumentation(nitro);
		if (!serverConfigFile) return;
		if (deprecatedInjectMode) {
			setupDeprecatedInjectMode(nitro, deprecatedInjectMode, isNitroV3, serverConfigFile, moduleOptions);
			return;
		}
		addServerConfigShimWithWarning(nitro);
		if (moduleOptions.debug) consoleSandbox(() => {
			console.log(`[BugTrack] Bundled \`${serverConfigFile}\` into the Nitro server build. The SDK initializes itself at server startup — no \`node --import\` preload needed.`);
		});
	});
}
function setupDeprecatedInjectMode(nitro, injectMode, isNitroV3, serverConfigFile, moduleOptions) {
	consoleSandbox(() => {
		console.warn(`[BugTrack] \`autoInjectServerBugTrack: '${injectMode}'\` is deprecated and will be removed in a future major version. The BugTrack server config is bundled into the Nitro server build by default now. Remove the option to use the default behavior.`);
	});
	if (injectMode === "top-level-import") {
		if (!(isNitroV3 && nitro.options.dev)) addServerConfigToBuild(moduleOptions, nitro, serverConfigFile);
		addBugTrackTopImport(moduleOptions, nitro);
	}
	if (injectMode === "experimental_dynamic-import") {
		addDynamicImportEntryFileWrapper(nitro, serverConfigFile, moduleOptions);
		if (moduleOptions.debug) consoleSandbox(() => {
			console.log("[BugTrack] Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.");
		});
	}
}
/**
* Adds the plugin that sets the managed tunnel's base path. The Cloudflare setup has no server config file, so it skips
* `setupNitroServer` and adds this on its own.
*/
function addTunnelPlugin(serverApi) {
	if (serverApi === "nuxt") return;
	const moduleDirResolver = createResolver(import.meta.url);
	addNitroPlugin(moduleDirResolver.resolve(serverApi === "nitro3" ? "./runtime/plugins/tunnel.server" : "./runtime/plugins/tunnel-legacy.server"));
}
// src/vite/orchestrion.ts
const IORedisDependencies = ["standard-as-callback"];
const CLOUDFLARE_DC_MODULE = "@bugtrack/cloudflare/orchestrion-diagnostics-channel";
/**
* Configures Nitro to bundle and transform dependencies that publish tracing
* events through diagnostics channels.
*
* `hasServerConfig` reflects whether a `bugtrack.server.config` file was found. On Node the SDK is
* initialized from that file, so orchestrion only makes sense when it exists. On Cloudflare the SDK
* is initialized through `withBugTrack` or `bugtrackCloudflareNitroPlugin` instead (no server config file), so the
* transform must still run there, detected via the Nitro preset.
*/
function setupOrchestrion(nuxt, serverApi, hasServerConfig, buildTimeInstrumentation) {
	if (buildTimeInstrumentation === false) return;
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (nuxt.options?._prepare) return;
		if (nuxt.options?.dev) return;
		const isCloudflare = isCloudflarePreset(nitroConfig.preset);
		if (!hasServerConfig && !isCloudflare) return;
		nitroConfig.rollupConfig ?? (nitroConfig.rollupConfig = {});
		if (nitroConfig.rollupConfig.plugins === null || nitroConfig.rollupConfig.plugins === void 0) nitroConfig.rollupConfig.plugins = [];
		else if (!Array.isArray(nitroConfig.rollupConfig.plugins)) nitroConfig.rollupConfig.plugins = [nitroConfig.rollupConfig.plugins];
		nitroConfig.rollupConfig.plugins.push(bugtrackOrchestrionPlugin(isCloudflare ? { dcModule: CLOUDFLARE_DC_MODULE } : {}), bugtrackCommonJSInteropPlugin());
		if (serverApi !== "nitro3") {
			const externals = nitroConfig.externals || (nitroConfig.externals = {});
			const inline = externals.inline;
			externals.inline = [.../* @__PURE__ */ new Set([
				...Array.isArray(inline) ? inline : inline ? [inline] : [],
				...INSTRUMENTED_MODULE_NAMES,
				...IORedisDependencies
			])];
		}
		const commonJS = nitroConfig.commonJS || (nitroConfig.commonJS = {});
		const interop = commonJSInteropOptions();
		commonJS.requireReturnsDefault ?? (commonJS.requireReturnsDefault = interop.requireReturnsDefault);
		commonJS.ignoreTryCatch ?? (commonJS.ignoreTryCatch = interop.ignoreTryCatch);
	});
}
// src/vite/sourceMapDeletion.ts
/**
* Globs for the source maps in Nitro's output directories of the sides whose source maps only exist because BugTrack
* enabled them. Empty until Nitro is set up. With the Vite builder, the Vite plugin removes the client maps itself.
*
* `sourcemaps.delete` replaces that rule: `true` covers both sides, `false` none.
*/
function getFallbackFilesToDelete(fallback, deleteOption) {
	if (fallback?.serverDir === void 0 || deleteOption === false) return [];
	const { serverDir, publicDir } = fallback;
	const client = deleteOption ?? fallback.client;
	const server = deleteOption ?? fallback.server;
	return [...client && publicDir !== void 0 ? getPublicSourceMapGlobs(publicDir, server ? void 0 : serverDir) : [], ...server ? [`${toGlobPath(serverDir)}/**/*.map`] : []];
}
/**
* `rollupConfig.output.sourcemap` overrides `sourcemap.server`, so the server source maps are then the user's.
* `sourcemaps.delete: true` removes the server maps, so no `sourceMappingURL` comment may point to them.
*/
function applyNitroSourceMapSettings(nitroConfig, fallback, deleteOption) {
	const userOutputSetting = nitroConfig.rollupConfig?.output?.sourcemap !== void 0;
	fallback.server && (fallback.server = !userOutputSetting);
	if (deleteOption === true && nitroConfig.sourceMap === true && !userOutputSetting) nitroConfig.sourceMap = "hidden";
}
/** Some presets write the server into the public dir, e.g. Cloudflare Pages into `dist/_worker.js`. */
function getPublicSourceMapGlobs(publicDir, keptServerDir) {
	const publicGlob = toGlobPath(publicDir);
	if (keptServerDir === void 0 || !isInDirectory(keptServerDir, publicDir)) return [`${publicGlob}/**/*.map`];
	const [serverDirName] = path.relative(publicDir, keptServerDir).split(path.sep);
	return [`${publicGlob}/*.map`, `${publicGlob}/!(${serverDirName})/**/*.map`];
}
/** Only the Vite builder runs the Vite plugin that removes the client source maps. */
function isViteBuilder(nuxt) {
	const { builder } = nuxt.options;
	return builder === void 0 || builder === "vite" || builder === "@nuxt/vite-builder";
}
function logBugTrackEnabledSourceMaps(fallback, deleteOption) {
	for (const side of ["client", "server"]) if (fallback[side] && deleteOption !== void 0) console.log(`[BugTrack] We enabled \`'hidden'\` source maps for your ${side}-side build. ${deleteOption ? "BugTrack deletes them from the build output." : "They stay in the build output, because `sourcemaps.delete` is `false`."}`);
	else if (fallback[side]) console.log(`[BugTrack] We enabled \`'hidden'\` source maps for your ${side}-side build. BugTrack deletes them after the upload. Set \`sourcemaps.delete: false\` to keep them.`);
}
/** The deletion globs are matched from the working directory and need forward slashes, also on Windows. */
function toGlobPath(directory) {
	return path.relative(process.cwd(), directory).split(path.sep).join("/") || ".";
}
/**
* Options for the Vite plugin of the client build. It removes the client maps BugTrack enabled, unless the
* user set `filesToDeleteAfterUpload`. The user's glob runs in the Nitro build instead, because a broad
* glob would also match the SSR maps Nitro still needs. The SDK never read the user's
* `deleteSourcemapsAfterUpload`, and `delete` replaces it.
*
* `sourcemaps.delete` replaces that rule for the client environment: `true` removes every client map, `false`
* none. The plugin does not get the option itself, because it would also remove the SSR maps.
*
* The Vite server runs no Nitro, so a second plugin runs in its server environments (`viteServer`) and applies
* the same rules to the server maps there.
*/
function withClientSourceMapDeletion(options, userSourcemaps, fallback, viteServer = false) {
	const getSide = (environment) => viteServer ? environment === "client" ? "client" : "server" : isClientEnvironment(environment) ? "client" : void 0;
	return {
		...options,
		sourcemaps: {
			...options.sourcemaps,
			filesToDeleteAfterUpload: void 0,
			sdkFilesToDeleteAfterUpload: void 0,
			delete: void 0,
			deleteSourcemapsAfterUpload: void 0,
			sdkDeleteSourceMaps: (environment) => {
				const side = getSide(environment);
				if (side === void 0) return;
				if (userSourcemaps?.delete !== void 0) return userSourcemaps.delete;
				return fallback[side] && userSourcemaps?.filesToDeleteAfterUpload === void 0 ? true : void 0;
			}
		}
	};
}
/**
* With the Vite environment API, one config holds the `client` and the server environments. Without it, the
* plugin is only part of the client config, which has no named environments.
*/
function isClientEnvironment(environment) {
	return environment === void 0 || environment === "client";
}
function withoutSourceMapDeletion(options) {
	return {
		...options,
		sourcemaps: {
			...options.sourcemaps,
			filesToDeleteAfterUpload: void 0,
			sdkFilesToDeleteAfterUpload: void 0,
			delete: void 0,
			deleteSourcemapsAfterUpload: void 0,
			sdkDeleteSourceMaps: false
		}
	};
}
async function deleteSourceMapsAfterBuild(options) {
	const sdkFilesToDeleteAfterUpload = await options.sourcemaps?.sdkFilesToDeleteAfterUpload;
	if (sdkFilesToDeleteAfterUpload === void 0) return;
	const deletionOptions = {
		...options,
		sourcemaps: {
			...options.sourcemaps,
			sdkFilesToDeleteAfterUpload
		}
	};
	await createBugTrackBuildPluginManager(deletionOptions, {
		buildTool: "nuxt",
		loggerPrefix: "[BugTrack Nuxt]"
	}).deleteArtifacts();
}
/**
* Deletes the files in `publicDir` that match `sdkFilesToDeleteAfterUpload`. Nitro answers a request for a file
* it listed at build time but cannot read with a 500. Files outside `publicDir` are deleted in `close`.
*/
async function deletePublicSourceMaps(options, publicDir) {
	const sdkFilesToDeleteAfterUpload = await options.sourcemaps?.sdkFilesToDeleteAfterUpload;
	if (sdkFilesToDeleteAfterUpload === void 0) return;
	const publicFiles = (await globFiles(sdkFilesToDeleteAfterUpload)).filter((file) => isInDirectory(file, publicDir));
	await Promise.all(publicFiles.map(async (file) => {
		logDebug(options, `Deleting ${file} before Nitro bundles the server.`);
		await fs.promises.rm(file, { force: true }).catch((error) => logDebug(options, `Could not delete ${file}.`, error));
	}));
}
function logDebug(options, ...messages) {
	if (options.debug) console.log("[BugTrack]", ...messages);
}
function isInDirectory(file, directory) {
	const relativePath = path.relative(directory, file);
	return relativePath !== "" && relativePath !== ".." && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath);
}
// src/vite/sourceMapSettings.ts
/** Returns the Nuxt source map setting that applies to the given runtime. */
function extractNuxtSourceMapSetting(nuxt, runtime) {
	if (!runtime) return;
	else return typeof nuxt.options?.sourcemap === "boolean" || typeof nuxt.options?.sourcemap === "string" ? nuxt.options.sourcemap : nuxt.options?.sourcemap?.[runtime];
}
/**
* Validates that source map settings are consistent between Nuxt and Vite/Nitro configurations.
* Logs a warning if conflicting settings are detected.
*/
function validateDifferentSourceMapSettings({ nuxtSettingKey, nuxtSettingValue, otherSettingKey, otherSettingValue }) {
	if (nuxtSettingValue !== otherSettingValue) console.warn(`[BugTrack] Source map generation settings are conflicting. BugTrack uses \`${nuxtSettingKey}: ${nuxtSettingValue}\`. However, a conflicting setting was discovered (\`${otherSettingKey}: ${otherSettingValue}\`). This setting was probably explicitly set in your configuration. BugTrack won't override this setting but it may affect source maps generation and upload. Without source maps, code snippets on the BugTrack Issues page will remain minified.`);
}
/**
* Whether BugTrack turns source maps on that the user did not set: when it uploads them, or when
* `sourcemaps.delete: false` keeps them for a manual upload.
*/
function bugtrackEnablesSourceMaps(moduleOptions) {
	const { sourcemaps } = moduleOptions;
	const { injectDebugIds, upload, legacyDisable } = resolveSourceMapsFeatures(sourcemaps);
	return legacyDisable === "disable-upload" || upload && hasSourceMapUploadCredentials(moduleOptions) || sourcemaps?.delete === false && injectDebugIds;
}
/** Logs that the user's source map setting is kept. */
function logKeepEnabledSourceMapSetting(bugtrackNuxtModuleOptions, settingKey, settingValue) {
	if (bugtrackNuxtModuleOptions.debug) console.log(`[BugTrack] \`${settingKey}\` is enabled with \`${settingValue}\`. This will correctly un-minify the code snippet on the BugTrack Issue Details page.`);
}
/** Warns that the user turned source maps off. */
function warnExplicitlyDisabledSourceMap(settingKey, isDebug) {
	if (isDebug) console.warn(`[BugTrack] Source map generation is currently disabled in your Vite configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`);
	else console.warn(`[BugTrack] Source map generation (\`${settingKey}\`) is disabled in your Vite configuration.`);
}
/** Logs that BugTrack turned source maps on. */
function logBugTrackEnablesSourceMap(settingKey, settingValue) {
	console.log(`[BugTrack] Enabled source map generation in the build options with \`${settingKey}: ${settingValue}\`.`);
}
// src/vite/bugtrackVitePlugin.ts
/**
* Creates a Vite plugin that adds the BugTrack Vite plugin and validates source map settings.
*/
function validateSourceMapsOptionsPlugin(options) {
	const { nuxt, moduleOptions, sourceMapsEnabled } = options;
	const isDebug = moduleOptions.debug;
	return {
		name: "bugtrack-nuxt-source-map-validation",
		config(viteConfig, env) {
			if (!sourceMapsEnabled || env.mode === "development" || nuxt.options?._prepare) return;
			const runtime = viteConfig.build?.ssr ? "server" : "client";
			const nuxtSourceMapSetting = extractNuxtSourceMapSetting(nuxt, runtime);
			viteConfig.build = viteConfig.build || {};
			const viteSourceMap = viteConfig.build.sourcemap;
			if (isDebug) console.log(`[BugTrack] Validating Vite config for the ${runtime} runtime.`);
			validateDifferentSourceMapSettings({
				nuxtSettingKey: `sourcemap.${runtime}`,
				nuxtSettingValue: nuxtSourceMapSetting,
				otherSettingKey: "viteConfig.build.sourcemap",
				otherSettingValue: viteSourceMap
			});
		}
	};
}
// src/vite/sourceMaps.ts
/** The public runtime config key that gives the release to the client SDK. */
const NUXT_RELEASE_RUNTIME_CONFIG_KEY = "_bugtrackRelease";
/**
*  Setup source maps for BugTrack inside the Nuxt module during build time (in Vite for Nuxt and Rollup for Nitro).
*/
function setupSourceMaps(moduleOptions, nuxt, addVitePlugin, hasClientConfigFile = false, viteServer = false) {
	warnOnRemovedBuildOptions(moduleOptions, ["unstable_bugtrackBundlerPluginOptions"]);
	const isDebug = moduleOptions.debug;
	const sourceMapsEnabled = resolveSourceMapsFeatures(moduleOptions.sourcemaps).legacyDisable !== true;
	const shouldDeleteFilesFallback = {
		client: true,
		server: true
	};
	nuxt.hook("modules:done", () => {
		if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) {
			const previousSourceMapSettings = changeNuxtSourceMapSettings(nuxt, moduleOptions);
			const bugtrackEnabled = bugtrackEnablesSourceMaps(moduleOptions);
			shouldDeleteFilesFallback.client = bugtrackEnabled && previousSourceMapSettings.client === "unset";
			shouldDeleteFilesFallback.server = bugtrackEnabled && previousSourceMapSettings.server === "unset";
			if (isDebug) logBugTrackEnabledSourceMaps(shouldDeleteFilesFallback, moduleOptions.sourcemaps?.delete);
		}
	});
	if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) {
		addVitePlugin([validateSourceMapsOptionsPlugin({
			nuxt,
			moduleOptions,
			sourceMapsEnabled
		})], {
			dev: false,
			build: true
		});
		const clientPluginOptions = {
			...getPluginOptions(moduleOptions),
			bundleSizeOptimizations: moduleOptions.bundleSizeOptimizations
		};
		addVitePlugin(bugtrackVitePlugin(withClientSourceMapDeletion(hasClientConfigFile ? moveClientReleaseToRuntimeConfig(nuxt, moduleOptions, clientPluginOptions) : clientPluginOptions, moduleOptions.sourcemaps, shouldDeleteFilesFallback)), {
			dev: false,
			build: true,
			server: false
		});
		if (viteServer) addVitePlugin(bugtrackVitePlugin(withClientSourceMapDeletion(clientPluginOptions, moduleOptions.sourcemaps, shouldDeleteFilesFallback, true)), {
			dev: false,
			build: true,
			client: false
		});
	}
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (nitroConfig.dev || nuxt.options?._prepare) return;
		nitroConfig.rollupConfig ?? (nitroConfig.rollupConfig = {});
		if (nitroConfig.rollupConfig.plugins === null || nitroConfig.rollupConfig.plugins === void 0) nitroConfig.rollupConfig.plugins = [];
		else if (!Array.isArray(nitroConfig.rollupConfig.plugins)) nitroConfig.rollupConfig.plugins = [nitroConfig.rollupConfig.plugins];
		if (!sourceMapsEnabled) {
			nitroConfig.rollupConfig.plugins.push(bugtrackRollupPlugin(getDisabledSourcemapsOptions({
				debug: moduleOptions.debug,
				injectModuleVersions: true,
				_metaOptions: { projectRoot: nuxt.options.rootDir }
			})));
			return;
		}
		validateNitroSourceMapSettings(nuxt, nitroConfig, moduleOptions);
		applyNitroSourceMapSettings(nitroConfig, shouldDeleteFilesFallback, moduleOptions.sourcemaps?.delete);
		if (isDebug) console.log("[BugTrack] Adding BugTrack Rollup plugin to the server runtime.");
		const serverPluginOptions = withoutSourceMapDeletion(getPluginOptions(moduleOptions, shouldDeleteFilesFallback));
		nitroConfig.rollupConfig.plugins.push(bugtrackRollupPlugin({
			...serverPluginOptions,
			injectModuleVersions: true,
			_metaOptions: {
				...serverPluginOptions._metaOptions,
				projectRoot: nuxt.options.rootDir
			}
		}));
	});
	nuxt.hook("nitro:init", (nitro) => {
		if (sourceMapsEnabled && !nitro.options.dev && !nuxt.options?._prepare) {
			var _nitro$options;
			const publicDir = nitro.options.output.publicDir;
			shouldDeleteFilesFallback.serverDir = nitro.options.output.serverDir;
			if (!isViteBuilder(nuxt)) shouldDeleteFilesFallback.publicDir = publicDir;
			const rollupConfig = (_nitro$options = nitro.options).rollupConfig ?? (_nitro$options.rollupConfig = { output: {} });
			rollupConfig.plugins = [rollupConfig.plugins, {
				name: "bugtrack-nuxt-public-source-map-deletion",
				async buildStart() {
					await deletePublicSourceMaps(getPluginOptions(moduleOptions, shouldDeleteFilesFallback), publicDir);
				}
			}];
		}
	});
	nuxt.hook("close", async () => {
		if (sourceMapsEnabled && !nuxt.options.dev && !nuxt.options?._prepare) await deleteSourceMapsAfterBuild(getPluginOptions(moduleOptions, shouldDeleteFilesFallback));
	});
}
/**
* The release usually changes on every commit. Injected into the client's startup chunks, it gives them, and every
* chunk that imports them, new content hashes on every release. Nuxt serializes the public runtime config into the
* page instead, from where the client config plugin hands it to the SDK.
*/
function moveClientReleaseToRuntimeConfig(nuxt, moduleOptions, pluginOptions) {
	if (moduleOptions.release?.inject === false) return pluginOptions;
	const release = resolveReleaseName(moduleOptions.release?.name);
	if (release) nuxt.options.runtimeConfig.public[NUXT_RELEASE_RUNTIME_CONFIG_KEY] = release;
	return {
		...pluginOptions,
		release: {
			...pluginOptions.release,
			...release && { name: release },
			inject: false
		}
	};
}
/**
* Normalizes the beginning of a path from e.g. ../../../ to ./
*/
function normalizePath(path) {
	return path.replace(/^(\.\.\/)+/, "./");
}
/**
*  Generates source maps upload options for the BugTrack Vite and Rollup plugin.
*
*  Only exported for Testing purposes.
*/
function getPluginOptions(moduleOptions, shouldDeleteFilesFallback) {
	const sourcemapsOptions = moduleOptions.sourcemaps || {};
	const filesToDeleteAfterUpload = resolveFilesToDeleteAfterUpload(moduleOptions, shouldDeleteFilesFallback);
	return {
		applicationKey: moduleOptions.applicationKey,
		org: moduleOptions.org ?? process.env.BUGTRACK_ORG,
		project: moduleOptions.project ?? process.env.BUGTRACK_PROJECT,
		authToken: moduleOptions.authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		telemetry: moduleOptions.telemetry ?? true,
		url: moduleOptions.bugtrackUrl ?? process.env.BUGTRACK_URL,
		headers: moduleOptions.headers,
		debug: moduleOptions.debug ?? false,
		silent: moduleOptions.silent ?? false,
		errorHandler: moduleOptions.errorHandler,
		bundleSizeOptimizations: moduleOptions.bundleSizeOptimizations && {
			...moduleOptions.bundleSizeOptimizations,
			excludeTracing: resolveExcludeTracing(moduleOptions.bundleSizeOptimizations.excludeTracing).server
		},
		release: {
			name: moduleOptions.release?.name,
			...moduleOptions.release
		},
		moduleMetadata: moduleOptions.moduleMetadata,
		_metaOptions: { telemetry: { metaFramework: "nuxt" } },
		sourcemaps: {
			disable: moduleOptions.sourcemaps?.disable,
			upload: sourcemapsOptions.upload,
			injectDebugIds: sourcemapsOptions.injectDebugIds,
			assets: sourcemapsOptions.assets ?? void 0,
			ignore: sourcemapsOptions.ignore ?? void 0,
			sdkFilesToDeleteAfterUpload: filesToDeleteAfterUpload,
			rewriteSources: sourcemapsOptions.rewriteSources ?? normalizePath,
			resolveSourceMap: sourcemapsOptions.resolveSourceMap
		}
	};
}
/**
* Determines which files to delete after the build. If the user set `filesToDeleteAfterUpload`, we use
* that. Otherwise we only delete the source maps BugTrack generated itself, i.e. when the `sourcemap` setting
* of a side resolved to `undefined` and BugTrack enabled `'hidden'`. This covers the server maps, and the
* client maps with a builder other than Vite. BugTrack deletes them in Nitro's output directories, which are
* only known once Nitro is set up.
*
* `sourcemaps.delete: true` deletes the source maps of both sides next to the user's files, and
* `sourcemaps.delete: false` only the user's files.
* @see https://nuxt.com/docs/4.x/api/nuxt-config#sourcemap
*/
function resolveFilesToDeleteAfterUpload(moduleOptions, shouldDeleteFilesFallback) {
	const deleteOption = moduleOptions.sourcemaps?.delete;
	const fallbackFilesToDelete = getFallbackFilesToDelete(shouldDeleteFilesFallback, deleteOption);
	const shouldDeleteFilesAfterUpload = fallbackFilesToDelete.length > 0;
	const filesToDeleteAfterUpload = moduleOptions.sourcemaps?.filesToDeleteAfterUpload;
	if (deleteOption === true) {
		const files = [...fallbackFilesToDelete, ...[filesToDeleteAfterUpload ?? []].flat()];
		return files.length > 0 ? files : void 0;
	}
	if (typeof filesToDeleteAfterUpload === "undefined" && shouldDeleteFilesAfterUpload && moduleOptions.debug) console.log(`[BugTrack] Deleting the generated source maps after the upload: ${fallbackFilesToDelete.join(", ")}`);
	return filesToDeleteAfterUpload !== void 0 ? filesToDeleteAfterUpload : shouldDeleteFilesAfterUpload ? fallbackFilesToDelete : void 0;
}
/** only exported for testing  */
function changeNuxtSourceMapSettings(nuxt, bugtrackModuleOptions) {
	nuxt.options.sourcemap = nuxt.options.sourcemap ?? {
		server: void 0,
		client: void 0
	};
	let previousUserSourceMapSetting = {
		client: void 0,
		server: void 0
	};
	const nuxtSourceMap = nuxt.options.sourcemap;
	const isDebug = bugtrackModuleOptions.debug;
	const bugtrackEnabled = bugtrackEnablesSourceMaps(bugtrackModuleOptions);
	if (typeof nuxtSourceMap === "string" || typeof nuxtSourceMap === "boolean" || typeof nuxtSourceMap === "undefined") switch (nuxtSourceMap) {
		case false:
			warnExplicitlyDisabledSourceMap("sourcemap", isDebug);
			previousUserSourceMapSetting = {
				client: "disabled",
				server: "disabled"
			};
			break;
		case "hidden":
		case true:
			logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap", nuxtSourceMap.toString());
			previousUserSourceMapSetting = {
				client: "enabled",
				server: "enabled"
			};
			break;
		case void 0:
			if (bugtrackEnabled) {
				nuxt.options.sourcemap = {
					server: "hidden",
					client: "hidden"
				};
				isDebug && logBugTrackEnablesSourceMap("sourcemap.client", "hidden");
				isDebug && logBugTrackEnablesSourceMap("sourcemap.server", "hidden");
			}
			previousUserSourceMapSetting = {
				client: "unset",
				server: "unset"
			};
	}
	else {
		if (nuxtSourceMap.client === false) {
			warnExplicitlyDisabledSourceMap("sourcemap.client", isDebug);
			previousUserSourceMapSetting.client = "disabled";
		} else if (["hidden", true].includes(nuxtSourceMap.client)) {
			logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap.client", nuxtSourceMap.client.toString());
			previousUserSourceMapSetting.client = "enabled";
		} else {
			if (bugtrackEnabled) {
				nuxt.options.sourcemap.client = "hidden";
				isDebug && logBugTrackEnablesSourceMap("sourcemap.client", "hidden");
			}
			previousUserSourceMapSetting.client = "unset";
		}
		if (nuxtSourceMap.server === false) {
			warnExplicitlyDisabledSourceMap("sourcemap.server", isDebug);
			previousUserSourceMapSetting.server = "disabled";
		} else if (["hidden", true].includes(nuxtSourceMap.server)) {
			logKeepEnabledSourceMapSetting(bugtrackModuleOptions, "sourcemap.server", nuxtSourceMap.server.toString());
			previousUserSourceMapSetting.server = "enabled";
		} else {
			if (bugtrackEnabled) {
				nuxt.options.sourcemap.server = "hidden";
				isDebug && logBugTrackEnablesSourceMap("sourcemap.server", "hidden");
			}
			previousUserSourceMapSetting.server = "unset";
		}
	}
	return previousUserSourceMapSetting;
}
/** Logs warnings about potentially conflicting source map settings.
*  Configures `sourcemapExcludeSources` and `sourcemapMinify` in Nitro to make source maps usable in BugTrack.
*
* only exported for testing
*/
function validateNitroSourceMapSettings(nuxt, nitroConfig, bugtrackModuleOptions) {
	const isDebug = bugtrackModuleOptions.debug;
	const nuxtSourceMap = extractNuxtSourceMapSetting(nuxt, "server");
	validateDifferentSourceMapSettings({
		nuxtSettingKey: "sourcemap.server",
		nuxtSettingValue: nuxtSourceMap,
		otherSettingKey: "nitro.sourceMap",
		otherSettingValue: nitroConfig.sourceMap
	});
	nitroConfig.rollupConfig = nitroConfig.rollupConfig || {};
	nitroConfig.rollupConfig.output = nitroConfig.rollupConfig.output || { sourcemap: void 0 };
	const nitroRollupSourceMap = nitroConfig.rollupConfig.output.sourcemap;
	if (typeof nitroRollupSourceMap !== "undefined" && [
		"hidden",
		"inline",
		true,
		false
	].includes(nitroRollupSourceMap)) validateDifferentSourceMapSettings({
		nuxtSettingKey: "sourcemap.server",
		nuxtSettingValue: nuxtSourceMap,
		otherSettingKey: "nitro.rollupConfig.output.sourcemap",
		otherSettingValue: nitroRollupSourceMap
	});
	nitroConfig.rollupConfig.output.sourcemapExcludeSources = false;
	nitroConfig.experimental = {
		...nitroConfig.experimental,
		sourcemapMinify: false
	};
	if (isDebug) console.log("[BugTrack] Set `sourcemapExcludeSources: false` (`nitro.rollupConfig.output`) and `sourcemapMinify: false` (`nitro.experimental`) in the Nuxt config. Source maps will now include the actual code to be able to un-minify code snippets in BugTrack.");
}
// src/vite/tracingChannel.ts
const NITRO_CHANNEL_GROUPS_OFF = {
	srvx: false,
	h3: false,
	unstorage: false,
	db0: false
};
/**
* Turns on the `nuxt.*` tracing channels for `nuxtTracingChannelIntegration`.
* A `tracingChannel` value in the Nuxt config of the app wins.
*/
async function enableNuxtTracingChannels(nuxt, serverApi) {
	if (!await hasNuxtCompatibility({ nuxt: ">=4.7.0" }, nuxt)) return;
	const layerConfigs = nuxt.options._layers.map((layer) => layer.config);
	const userValue = mergeLayerValues(layerConfigs.map((config) => config?.tracingChannel));
	const deprecatedUserValue = mergeLayerValues(layerConfigs.map((config) => config?.nitro?.tracingChannel));
	if (typeof userValue === "boolean" || typeof deprecatedUserValue === "boolean") return;
	if (!userValue && !deprecatedUserValue && nuxt.options.tracingChannel) return;
	nuxt.options.tracingChannel = {
		nuxt: true,
		...serverApi === "nitro3" && NITRO_CHANNEL_GROUPS_OFF,
		...userValue,
		...deprecatedUserValue
	};
}
/** Merges the layer values as Nuxt does. The first layer that sets a key wins, and the app is the first layer. */
function mergeLayerValues(values) {
	return values.reduce((merged, value) => {
		if (typeof merged === "object" && typeof value === "object") return {
			...value,
			...merged
		};
		return merged ?? value;
	}, void 0);
}
// src/vite/viteServer.ts
const SERVER_ENTRY_ALIAS = "#server-entry";
/**
* Sets up the server SDK on the Vite server (`server.builder: 'vite'`), which runs no Nitro. The
* `ssr` build imports the BugTrack server config and the meta tag hook at the top of the server entry,
* orchestrion instruments the dependencies in that build, and an app plugin captures render errors.
*/
function setupViteServer(nuxt, serverConfigFile, moduleOptions) {
	if (nuxt.options._prepare) return;
	warn("Support for the Nuxt Vite server (`server.builder: 'vite'`) is experimental and can change in a minor release. The server SDK starts only in production builds that run on Node.js.");
	warnOnDeprecatedInjectMode(moduleOptions);
	if (nuxt.options.dev) return;
	const moduleDirResolver = createResolver(import.meta.url);
	const configPath = createResolver(nuxt.options.rootDir).resolve(serverConfigFile);
	const metaTagsPath = moduleDirResolver.resolve("./runtime/vite-server");
	const importPaths = [
		addRuntimeFlagsTemplate(() => getLayerPublicFilePaths(nuxt)).dst,
		configPath,
		metaTagsPath
	];
	let isConfigBundled = false;
	addVitePlugin(bugtrackServerEntryPlugin(importPaths, () => {
		isConfigBundled = true;
	}), { client: false });
	addPlugin({
		src: moduleDirResolver.resolve("./runtime/plugins/render-error.server"),
		mode: "server"
	});
	if (moduleOptions.buildTimeInstrumentation !== false) addVitePlugin({
		...bugtrackOrchestrionPlugin$1(),
		applyToEnvironment: isSsrEnvironment
	}, { client: false });
	nuxt.hook("build:done", () => {
		if (!isConfigBundled) warn(`Could not add the BugTrack server config to the server build: no \`ssr\` module resolved from \`${SERVER_ENTRY_ALIAS}\`. The server SDK does not start. Load the config with \`node --import\` instead.`);
	});
}
/**
* Prepends side-effect imports to the module behind `#server-entry`, the documented seam through
* which every deploy target reaches the Nuxt renderer. The imports evaluate once, before the
* server handles its first request.
*/
function bugtrackServerEntryPlugin(importPaths, onBundled) {
	let serverEntryId;
	return {
		name: "bugtrack-nuxt-server-entry",
		applyToEnvironment: isSsrEnvironment,
		async buildStart() {
			serverEntryId = (await this.resolve(SERVER_ENTRY_ALIAS))?.id;
		},
		transform: {
			order: "pre",
			handler(code, id) {
				if (id !== serverEntryId) return null;
				onBundled();
				return {
					code: `${importPaths.map((path) => `import ${stringifyForCodeInjection(path)};`).join("")}${code}`,
					map: null
				};
			}
		}
	};
}
function isSsrEnvironment(environment) {
	return environment.name === "ssr";
}
function warnOnDeprecatedInjectMode(moduleOptions) {
	const injectMode = moduleOptions.autoInjectServerBugTrack;
	if (injectMode) warn(`\`autoInjectServerBugTrack: '${injectMode}'\` is deprecated and has no effect on the Vite server. The BugTrack server config is bundled into the server build. Remove the option.`);
}
function warn(message) {
	consoleSandbox(() => {
		console.warn(`[BugTrack] ${message}`);
	});
}
// src/module.ts
var module_default = defineNuxtModule({
	meta: {
		name: "@bugtrack/nuxt/module",
		configKey: "bugtrack",
		compatibility: { nuxt: ">=3.7.0" }
	},
	defaults: {},
	async setup(moduleOptionsParam, nuxt) {
		if (moduleOptionsParam?.enabled === false) return;
		const serverApi = resolveServerApi();
		const moduleOptions = {
			...moduleOptionsParam,
			autoInjectServerBugTrack: moduleOptionsParam.autoInjectServerBugTrack,
			experimental_entrypointWrappedFunctions: moduleOptionsParam.experimental_entrypointWrappedFunctions || [
				"default",
				"handler",
				"server"
			]
		};
		const moduleDirResolver = createResolver(import.meta.url);
		const buildDirResolver = createResolver(nuxt.options.buildDir);
		const clientConfigFile = await findDefaultSdkInitFile("client", nuxt, moduleOptions);
		if (clientConfigFile) {
			addPluginTemplate({
				mode: "client",
				filename: "bugtrack-client-config.mjs",
				order: 0,
				getContents: () => `
          import { defineNuxtPlugin, useRuntimeConfig } from "#imports";

          export default defineNuxtPlugin({
            name: 'bugtrack-client-config',
            async setup() {
              const runtimeConfig = useRuntimeConfig();
              globalThis.${NUXT_BASE_PATH_GLOBAL} = runtimeConfig.app.baseURL;
              globalThis.${NUXT_BUILD_ASSETS_DIR_GLOBAL} = runtimeConfig.app.buildAssetsDir;
              globalThis.${NUXT_CDN_URL_GLOBAL} = runtimeConfig.app.cdnURL;
              const bugtrackRelease = runtimeConfig.public.${NUXT_RELEASE_RUNTIME_CONFIG_KEY};
              if (bugtrackRelease) {
                globalThis.BUGTRACK_RELEASE = { id: bugtrackRelease };
              }
              await import("${buildDirResolver.resolve(`/${clientConfigFile}`)}")
            }
          });`
			});
			addPlugin({
				src: moduleDirResolver.resolve("./runtime/plugins/bugtrack.client"),
				mode: "client",
				order: 1
			});
		}
		const serverConfigFile = await findDefaultSdkInitFile("server", nuxt, moduleOptions);
		const cloudflareOptionsFile = await findCloudflareOptionsFile(nuxt, moduleOptions);
		const isMinNuxtV4 = parseInt(nuxt._version?.split(".")[0] ?? "3", 10) >= 4;
		if (serverConfigFile || cloudflareOptionsFile) await enableNuxtTracingChannels(nuxt, serverApi);
		setupOrchestrion(nuxt, serverApi, !!serverConfigFile, moduleOptions.buildTimeInstrumentation);
		if (cloudflareOptionsFile) setupCloudflareEntry(nuxt, cloudflareOptionsFile);
		if (serverApi === "nuxt") {
			if (serverConfigFile) setupViteServer(nuxt, serverConfigFile, moduleOptions);
		} else if (serverConfigFile || cloudflareOptionsFile) setupNitroServer(nuxt, serverApi, serverConfigFile, moduleOptions, !!cloudflareOptionsFile);
		else addTunnelPlugin(serverApi);
		if (isMinNuxtV4) addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector.server"),
			mode: "server"
		});
		else addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/route-detector-legacy.server"),
			mode: "server"
		});
		if (nuxt.options.experimental.ssrErrorBoundary) addPlugin({
			src: moduleDirResolver.resolve("./runtime/plugins/error-boundary.server"),
			mode: "server"
		});
		if (clientConfigFile || serverConfigFile || cloudflareOptionsFile) {
			warnOnConflictingSourceMapOptions(moduleOptions.sourcemaps);
			setupSourceMaps(moduleOptions, nuxt, addVitePlugin, !!clientConfigFile, serverApi === "nuxt");
		}
		let pagesData = [];
		nuxt.hooks.hook("pages:extend", (pages) => {
			pagesData = pages.map((page) => ({
				file: page.file,
				path: page.path
			})).filter((page) => {
				return page.path.includes(":") || page?.file?.includes("[");
			});
		});
		if (isMinNuxtV4) {
			const pagesDataVirtualModuleId = "#bugtrack/nuxt-pages-data.mjs";
			addVitePlugin({
				name: "bugtrack-nuxt-pages-data-virtual",
				resolveId: (id) => id === pagesDataVirtualModuleId ? `\0${pagesDataVirtualModuleId}` : null,
				load: (id) => id === `\0${pagesDataVirtualModuleId}` ? `export default ${stringifyForCodeInjection(pagesData, null, 2)};` : void 0
			});
		} else addTemplate({
			filename: "bugtrack--nuxt-pages-data.mjs",
			getContents: () => `export default ${stringifyForCodeInjection(pagesData, null, 2)};`
		});
		nuxt.hook("prepare:types", (options) => {
			const tsConfig = options.tsConfig;
			if (!tsConfig.include) tsConfig.include = [];
			if (clientConfigFile) {
				const relativePath = path$1.relative(nuxt.options.buildDir, clientConfigFile);
				tsConfig.include.push(relativePath);
			}
			if (serverConfigFile) {
				const relativePath = path$1.relative(nuxt.options.buildDir, serverConfigFile);
				tsConfig.include.push(relativePath);
			}
			if (cloudflareOptionsFile) {
				const relativePath = path$1.relative(nuxt.options.buildDir, cloudflareOptionsFile);
				tsConfig.include.push(relativePath);
			}
		});
	}
});
export { module_default as default };
