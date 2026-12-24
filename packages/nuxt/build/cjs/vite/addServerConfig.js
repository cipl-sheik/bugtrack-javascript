const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_fs = require("node:fs");
let node_path = require("node:path");
let node_url = require("node:url");
let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
const require_publicFiles = require("./publicFiles.js");
const require_utils = require("./utils.js");
const require_vercelCrons = require("./vercelCrons.js");
fs = require_runtime.__toESM(fs);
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
	const name = (0, node_path.basename)(sourcePath);
	return name === "bugtrack.server.config" || CONFIG_EXTENSIONS.some((ext) => name === `bugtrack.server.config${ext}`);
}
/**
*  Adds the `bugtrack.server.config.ts` file as `bugtrack.server.config.mjs` to the `.output` directory to be able to reference this file in the node --import option.
*
*  By adding a Rollup plugin to the Nitro Rollup options, the BugTrack server config is transpiled and emitted to the server build.
*/
function addServerConfigToBuild(moduleOptions, nitro, serverConfigFile) {
	require_utils.addNitroBuildPlugin(nitro, () => injectServerConfigPlugin(nitro, serverConfigFile, moduleOptions.debug));
}
/**
*  Adds the BugTrack server config import at the top of the server entry file to load the SDK on the server.
*  This is necessary for environments where modifying the node option `--import` is not possible.
*  However, only limited tracing instrumentation is supported when doing this.
*/
function addBugTrackTopImport(moduleOptions, nitro) {
	nitro.hooks.hook("close", async () => {
		const fileNameFromCommand = nitro.options.commands.preview && require_utils.getFilenameFromNodeStartCommand(nitro.options.commands.preview);
		const entryFileName = fileNameFromCommand ? fileNameFromCommand : typeof nitro.options.rollupConfig?.output.entryFileNames === "string" ? nitro.options.rollupConfig?.output.entryFileNames : ["netlify"].includes(nitro.options.preset) ? "server.mjs" : "index.mjs";
		const entryFilePath = (0, _nuxt_kit.createResolver)(nitro.options.output.serverDir).resolve(entryFileName);
		try {
			fs.readFile(entryFilePath, "utf8", (err, data) => {
				const updatedContent = `import './${require_utils.SERVER_CONFIG_FILENAME}.mjs';\n${data}`;
				fs.writeFile(entryFilePath, updatedContent, "utf8", () => {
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
	const configPath = (0, _nuxt_kit.createResolver)(nuxt.options.rootDir).resolve(serverConfigFile);
	let publicFilePaths = [];
	let nitroOptions;
	nuxt.hook("nitro:init", (nitro) => {
		publicFilePaths = require_publicFiles.getNitroPublicFilePaths(nitro, nuxt);
		nitroOptions = nitro.options;
	});
	const runtimeFlagsTemplate = require_utils.addRuntimeFlagsTemplate(() => publicFilePaths, () => monitorVercelCrons && nitroOptions ? require_vercelCrons.collectVercelCrons(nuxt.options.rootDir, nitroOptions) : []);
	const configPluginTemplate = (0, _nuxt_kit.addTemplate)({
		filename: "bugtrack-server-config-plugin.mjs",
		write: true,
		getContents: () => `import ${(0, _bugtrack_core.stringifyForCodeInjection)(runtimeFlagsTemplate.dst)};\nimport ${(0, _bugtrack_core.stringifyForCodeInjection)(configPath)};\nexport default () => {};\n`
	});
	(0, _nuxt_kit.addNitroPlugin)(configPluginTemplate.dst);
	if (isLegacyNitro) nuxt.options.nitro.moduleSideEffects = [
		...nuxt.options.nitro.moduleSideEffects ?? [],
		configPath,
		runtimeFlagsTemplate.dst
	];
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (require_utils.isCloudflarePreset(nitroConfig.preset)) {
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
		if (nuxt.options._prepare || !require_utils.isCloudflarePreset(nitro.options.preset)) return;
		nitro.options.plugins = (nitro.options.plugins ?? []).filter((plugin) => plugin !== configPluginTemplate.dst);
		if (hasCloudflareOptionsFile) return;
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.warn(`[BugTrack] Found \`${(0, node_path.basename)(configPath)}\`, but the Nitro preset targets Cloudflare, where this file is not used. Set up the SDK in \`bugtrack.cloudflare.config.ts\` instead: https://docs.bugtrack.io/platforms/javascript/guides/nuxt/install/cloudflare-workers/`);
		});
	});
}
/**
* Writes a shim to the former `--import` config path, so existing `node --import` start commands
* keep working now that the config is bundled into the server build.
*/
function addServerConfigShimWithWarning(nitro) {
	nitro.hooks.hook("close", async () => {
		if (nitro.options.dev || nitro.options.preset === "nitro-prerender" || require_utils.isCloudflarePreset(nitro.options.preset)) return;
		const shimPath = (0, _nuxt_kit.createResolver)(nitro.options.output.serverDir).resolve(`${require_utils.SERVER_CONFIG_FILENAME}.mjs`);
		const contents = [
			"// Generated by @bugtrack/nuxt.",
			"// The BugTrack server config is bundled into the server build and initializes automatically.",
			"// This file only keeps existing `node --import ./.output/server/bugtrack.server.config.mjs` commands working.",
			"console.warn('[BugTrack] The `--import` flag for the BugTrack server config is no longer needed and should be removed.');",
			""
		].join("\n");
		try {
			await fs.promises.writeFile(shimPath, contents, "utf8");
		} catch (error) {
			(0, _bugtrack_core.consoleSandbox)(() => {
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
		resolvedBugTrackConfigPath: (0, _nuxt_kit.createResolver)(nitro.options.rootDir).resolve(serverConfigFile),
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
			const configPath = (0, _nuxt_kit.createResolver)(nitro.options.rootDir).resolve(serverConfigFile);
			if (!(0, node_fs.existsSync)(configPath)) {
				if (isDebug) _bugtrack_core.debug.log(`[BugTrack] BugTrack server config file not found: ${configPath}`);
				return;
			}
			this.emitFile({
				type: "chunk",
				id: `${filePrefix}${serverConfigFile}`,
				fileName: `${require_utils.SERVER_CONFIG_FILENAME}.mjs`
			});
		},
		resolveId(source) {
			if (source.startsWith(filePrefix)) {
				const originalFilePath = source.replace(filePrefix, "");
				return { id: (0, _nuxt_kit.createResolver)(nitro.options.rootDir).resolve(originalFilePath) };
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
			const resolvable = require_utils.toResolvablePath(source);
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
				return resolution.id.includes(`.mjs?bugtrack-query-wrapped-entry`) ? resolution.id : `${resolutionIdPrefix}${resolution.id.concat(require_utils.BUGTRACK_WRAPPED_ENTRY).concat(require_utils.constructWrappedFunctionExportQuery(moduleInfo.exportedBindings, experimental_entrypointWrappedFunctions, debug)).concat(require_utils.QUERY_END_INDICATOR)}`;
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
				const entryId = require_utils.removeBugTrackQueryFromPath(id).slice(4);
				const entryIdUrl = (0, node_url.pathToFileURL)(entryId).href;
				const configUrl = (0, node_url.pathToFileURL)(resolvedBugTrackConfigPath).href;
				const reExportedFunctions = id.includes("?bugtrack-query-wrapped-functions=") || id.includes("?bugtrack-query-reexported-functions=") ? require_utils.constructFunctionReExport(id, entryIdUrl) : "";
				return `import ${(0, _bugtrack_core.stringifyForCodeInjection)(configUrl)};\nimport(${(0, _bugtrack_core.stringifyForCodeInjection)(entryIdUrl)});\n${reExportedFunctions}\n`;
			}
			return null;
		}
	};
}
exports.addBugTrackTopImport = addBugTrackTopImport;
exports.addDynamicImportEntryFileWrapper = addDynamicImportEntryFileWrapper;
exports.addServerConfigPlugin = addServerConfigPlugin;
exports.addServerConfigShimWithWarning = addServerConfigShimWithWarning;
exports.addServerConfigToBuild = addServerConfigToBuild;
exports.wrapEntryWithDynamicImport = wrapEntryWithDynamicImport;

//# sourceMappingURL=addServerConfig.js.map