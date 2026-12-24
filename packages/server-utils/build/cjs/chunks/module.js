let node_fs = require("node:fs");
let node_path = require("node:path");
let node_url = require("node:url");
let _bugtrack_core = require("@bugtrack/core");
const require_orchestrion_bundler_rollup = require("../orchestrion/bundler/rollup.js");
// src/nitro/sourceMaps.ts
/**
* Makes Nitro emit the server source maps BugTrack needs, and uploads them from Nitro's server output on `compiled`.
* Returns the release to set on the server, unless `release.inject` is `false`.
*
* The build plugin manager decides with the rules of the bundler plugins: BugTrack turns hidden source maps on only
* when Nitro's `sourcemap` is unset and the maps can be uploaded (or `sourcemaps.delete: false` keeps them), and
* removes the maps it turned on after the upload. A `sourcemap` the user set stays.
*/
function setupNitroSourceMaps(nitro, options, createBuildPluginManager) {
	if (nitro.options.dev || nitro.options.preset === "nitro-prerender" || (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).legacyDisable === true) return;
	const manager = createBuildPluginManager(getBuildPluginOptions(options), {
		buildTool: "nitro",
		loggerPrefix: "[bugtrack-nitro-module]"
	});
	const kind = getSourceMapKind(nitro);
	const decision = manager.sourceMaps.decide(kind, { log: false });
	if (kind === "off" || kind === "inline") {
		if (decision.log) manager.logger.debug(decision.log.message);
	} else manager.sourceMaps.logDecision(decision);
	if (decision.enableHidden) nitro.options.sourcemap = "hidden";
	const hasSourceMapFiles = kind === "visible" || kind === "hidden" || decision.enableHidden;
	if (hasSourceMapFiles) nitro.options.experimental = {
		...nitro.options.experimental,
		sourcemapMinify: false
	};
	nitro.hooks.hook("compiled", async () => {
		const serverDir = nitro.options.output.serverDir;
		const serverOutputDirs = findServerOutputDirs(nitro.options.output);
		const { upload } = (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps);
		await manager.telemetry.emitBundlerPluginExecutionSignal();
		await manager.createRelease();
		if (!hasSourceMapFiles) return;
		await manager.injectDebugIds(serverOutputDirs);
		const { uploaded } = upload ? await manager.uploadSourcemaps([serverDir], { prepareArtifacts: false }) : { uploaded: false };
		if (decision.deleteAfterUpload) {
			if (!manager.sourceMaps.uploadPossible || uploaded || options.sourcemaps?.delete === true) await manager.sourceMaps.deleteFromOutput(serverOutputDirs.flatMap(findSourceMapFiles));
			else manager.logger.error("The source maps were not uploaded, so they stay in the build output.");
		}
		if (upload || options.sourcemaps?.delete === true) await manager.deleteArtifacts();
	});
	const { name, inject } = manager.normalizedOptions.release;
	return inject === false ? void 0 : name;
}
function getBuildPluginOptions(options) {
	return {
		org: options.org,
		project: options.project,
		authToken: options.authToken,
		url: options.bugtrackUrl,
		headers: options.headers,
		telemetry: options.telemetry,
		silent: options.silent,
		errorHandler: options.errorHandler,
		debug: options.debug,
		release: options.release,
		sourcemaps: {
			...options.sourcemaps,
			rewriteSources: options.sourcemaps?.rewriteSources ?? ((source) => source.replace(/^(\.\.\/)+/, "./"))
		},
		_metaOptions: { telemetry: { metaFramework: "nitro" } }
	};
}
/**
* Nitro resolves its options before it installs modules, and its default for `sourcemap` is `false`. So `sourcemap`
* counts as unset when it is off and no config layer other than a preset sets it. `output.sourcemap` of the bundler
* config overrides `sourcemap` in the build output.
*/
function getSourceMapKind(nitro) {
	const userLayers = (nitro.options._c12?.layers ?? []).map((layer) => layer.config).filter((config) => config && !config._meta);
	const bundlerSourcemap = userLayers.map((config) => config?.rolldownConfig?.output?.sourcemap ?? config?.rollupConfig?.output?.sourcemap).find((setting) => setting !== void 0);
	const sourcemap = bundlerSourcemap ?? nitro.options.sourcemap;
	const userSet = bundlerSourcemap !== void 0 || userLayers.some((config) => config?.sourcemap !== void 0);
	if (!sourcemap && !userSet) return "unset";
	if (sourcemap === "hidden" || sourcemap === "inline") return sourcemap;
	return sourcemap ? "visible" : "off";
}
/**
* The server output and the copies that presets make of it on `compiled` before this module's hook runs, such as
* the functions of `vercel.functionRules`: everything in the output directory except the public assets.
*/
function findServerOutputDirs({ serverDir, dir, publicDir }) {
	if (!dir || (0, node_path.relative)(dir, serverDir) === "" || !isInside(serverDir, dir) || publicDir && isInside(dir, publicDir)) return [serverDir];
	return (0, node_fs.readdirSync)(dir, { withFileTypes: true }).map((entry) => entry.isDirectory() ? (0, node_path.join)(dir, entry.name) : void 0).filter((entryDir) => !!entryDir && !(publicDir && isInside(publicDir, entryDir)));
}
function isInside(path, dir) {
	const relativePath = (0, node_path.relative)(dir, path);
	return !relativePath.startsWith("..") && !(0, node_path.isAbsolute)(relativePath);
}
function findSourceMapFiles(dir) {
	return (0, node_fs.readdirSync)(dir, {
		recursive: true,
		encoding: "utf8"
	}).filter((file) => file.endsWith(".map") && !file.split(/[\\/]/).includes("node_modules")).map((file) => (0, node_path.join)(dir, file));
}
// src/nitro/module.ts
const BUGTRACK_NITRO_INSTANCE = Symbol.for("bugtrack.nitro.instance");
const RUNTIME_PLUGIN_ID = "#bugtrack/nitro-plugin";
const RELEASE_MODULE_ID = "#bugtrack/nitro-release";
const SERVER_CONFIG_FILE_NAME = "bugtrack.server.config";
const SERVER_CONFIG_FILE_EXTENSIONS = [
	"ts",
	"js",
	"mjs",
	"cjs",
	"mts",
	"cts"
];
const ORCHESTRION_PLUGIN_NAMES = ["code-transformer", "bugtrack-orchestrion-disabled"];
/**
* Creates the BugTrack Nitro module. In one Nitro app, only one instance does anything; see {@link getActiveInstance}.
*/
function createBugTrackNitroModule(options, { installedBy = "module", createBuildPluginManager } = {}) {
	const instance = {
		id: Symbol("bugtrack.nitro.instance"),
		installedBy
	};
	return {
		name: "bugtrack",
		[BUGTRACK_NITRO_INSTANCE]: instance,
		setup(nitro) {
			const activeInstance = getActiveInstance(nitro, instance);
			if (activeInstance.id !== instance.id) {
				nitro.logger.warn(duplicateInstanceWarning(activeInstance, instance));
				return;
			}
			enableNitroTracingChannels(nitro);
			if (installedBy === "module" && options.buildTimeInstrumentation !== false) addOrchestrionTransform(nitro);
			const release = createBuildPluginManager ? setupNitroSourceMaps(nitro, options, createBuildPluginManager) : void 0;
			registerRuntimePlugin(nitro, options.serverConfigFile, release);
		}
	};
}
function getInstance(mod) {
	if (!mod || typeof mod !== "object" && typeof mod !== "function") return;
	return mod[BUGTRACK_NITRO_INSTANCE];
}
/**
* The instance that sets BugTrack up for this Nitro app: the one a Vite plugin installed, otherwise the first one in
* `modules`. Nitro's Vite plugin appends the `nitro` module of each Vite plugin to `modules` before Nitro installs
* any, so every instance sees all of them. Options are never merged.
*/
function getActiveInstance(nitro, self) {
	const instances = (nitro.options.modules ?? []).map(getInstance).filter((instance) => instance !== void 0);
	if (!instances.some((instance) => instance.id === self.id)) instances.push(self);
	return instances.find((instance) => instance.installedBy === "vite") ?? instances[0] ?? self;
}
function duplicateInstanceWarning(active, self) {
	return `[BugTrack] BugTrack is set up more than once in this Nitro app. Only ${active.installedBy === "vite" ? "`bugtrackVitePlugin`" : "the first `bugtrackNitro()` in `modules`"} sets it up, with its own options; this instance does nothing.${active.installedBy === "vite" && self.installedBy === "module" ? " Remove `bugtrackNitro()` from `modules` in your Nitro config." : ""}`;
}
/**
* Turns on Nitro's `tracingChannel` option, so h3, srvx, unstorage and db0 publish the tracing channels that
* `nitroIntegration` subscribes to.
*
* Nitro resolves the option before it installs modules, so this does what its resolver does
* (`src/config/resolvers/tracing.ts` in nitrojs/nitro). Its virtual modules read the option only when they render,
* during the build. An option that is already set stays as it is, such as a user's `false`.
*/
function enableNitroTracingChannels(nitro) {
	if (nitro.options.tracingChannel !== void 0) return;
	nitro.options.tracingChannel = {
		srvx: true,
		h3: true,
		unstorage: true,
		db0: true
	};
	nitro.options.plugins.push("#nitro/virtual/tracing");
}
/**
* Registers the BugTrack runtime plugin as the first Nitro plugin. It imports the server config, so `BugTrack.init()`
* runs before the other plugins load, and then captures the errors of the app and its tasks and serves the managed
* tunnel under the app's base path.
*
* The plugin is a virtual module, so it is always bundled and can import Nitro's virtual modules. The server config
* needs no `definePlugin` and Nitro needs no `serverDir` to find it.
*
* A `release` is set in a module that the plugin imports before the server config, so `BugTrack.init()` picks it up.
*/
function registerRuntimePlugin(nitro, serverConfigFile, release) {
	const configFile = serverConfigFile === false ? void 0 : findServerConfigFile(nitro, serverConfigFile);
	const importedConfigFile = configFile && !isNitroPlugin(nitro, configFile) ? configFile : void 0;
	if (release) nitro.options.virtual[RELEASE_MODULE_ID] = () => `globalThis.BUGTRACK_RELEASE = { id: ${(0, _bugtrack_core.stringifyForCodeInjection)(release)} };\n`;
	nitro.options.virtual[RUNTIME_PLUGIN_ID] = () => [
		...release ? [`import ${(0, _bugtrack_core.stringifyForCodeInjection)(RELEASE_MODULE_ID)};`] : [],
		importedConfigFile ? `import ${(0, _bugtrack_core.stringifyForCodeInjection)(importedConfigFile)};` : "",
		"import { tasks } from \"#nitro/virtual/tasks\";",
		"import { useRuntimeConfig } from \"nitro/runtime-config\";",
		`import { setupBugTrackNitroApp } from ${(0, _bugtrack_core.stringifyForCodeInjection)(getRuntimePluginPath())};`,
		"export default function bugtrackNitroPlugin(nitroApp) {",
		"  setupBugTrackNitroApp(nitroApp, tasks, useRuntimeConfig());",
		"}",
		""
	].join("\n");
	nitro.options.plugins.unshift(RUNTIME_PLUGIN_ID);
}
function getRuntimePluginPath() {
	return (0, node_path.resolve)((0, node_path.dirname)((0, node_url.fileURLToPath)(require("url").pathToFileURL(__filename).href)), "../integrations/nitro/runtimePlugin.js").replace(/\\/g, "/");
}
function findServerConfigFile(nitro, serverConfigFile) {
	const { rootDir } = nitro.options;
	if (serverConfigFile === void 0) return SERVER_CONFIG_FILE_EXTENSIONS.map((ext) => (0, node_path.resolve)(rootDir, `${SERVER_CONFIG_FILE_NAME}.${ext}`)).find(node_fs.existsSync);
	const file = (0, node_path.resolve)(rootDir, serverConfigFile);
	if ((0, node_fs.existsSync)(file)) return file;
	nitro.logger.warn(`[BugTrack] The \`serverConfigFile\` option points to \`${serverConfigFile}\`, but there is no file at \`${file}\`. BugTrack will not be initialized on the server.`);
}
function isNitroPlugin(nitro, file) {
	return nitro.options.plugins.includes(file) || nitro.options.scanDirs.some((dir) => file.startsWith((0, node_path.join)(dir, "plugins") + node_path.sep));
}
/**
* Adds the orchestrion code transform to Nitro's Rollup or Rolldown build, so instrumented dependencies publish
* `diagnostics_channel` events from the bundle.
*/
function addOrchestrionTransform(nitro) {
	onNitroBundlerConfig(nitro, (bundlerConfig) => addOrchestrionPlugin(nitro, bundlerConfig), (builder) => nitro.logger.warn(`[BugTrack] BugTrack's code transform supports only the \`rollup\` and \`rolldown\` builders, so with the \`${builder}\` builder, the dependencies bundled into the server are not instrumented.`));
}
/**
* Calls `callback` with the Rollup or Rolldown config of the Nitro server build, or `onUnsupportedBuilder` with the
* name of any other builder.
*
* Nitro 3 release candidates pass the config to `build:config` and warn that `rollup:before` is deprecated. Nitro 2
* and the Nitro 3 betas have only `rollup:before`. Nightlies keep it too, because the older ones lack `build:config`.
*/
function onNitroBundlerConfig(nitro, callback, onUnsupportedBuilder) {
	if (!hasBuildConfigHook(nitro.meta?.version)) {
		nitro.hooks.hook("rollup:before", (_nitro, bundlerConfig) => callback(bundlerConfig));
		return;
	}
	nitro.hooks.hook("build:config", (_nitro, buildConfig) => {
		const bundlerConfig = buildConfig.rolldown ?? buildConfig.rollup;
		if (bundlerConfig) callback(bundlerConfig);
		else onUnsupportedBuilder?.(buildConfig.builder ?? "unknown");
	});
}
function hasBuildConfigHook(version = "") {
	return /^3\.\d+\.\d+(?:-rc\b.*)?$/.test(version);
}
function addOrchestrionPlugin(nitro, bundlerConfig) {
	const plugins = flattenPlugins(bundlerConfig.plugins);
	if (plugins.some(isOrchestrionPlugin)) {
		nitro.logger.warn("[BugTrack] Nitro's bundler config already has BugTrack's code transform, for example from `bugtrackRollupPlugin` in `rollupConfig.plugins`. The `bugtrackNitro()` module does not add it again. Using `bugtrackNitro()` together with `bugtrackRollupPlugin` is not supported.");
		return;
	}
	bundlerConfig.plugins = [...plugins, require_orchestrion_bundler_rollup.bugtrackOrchestrionPlugin()];
}
function flattenPlugins(plugins) {
	if (Array.isArray(plugins)) return plugins.flatMap(flattenPlugins);
	return plugins ? [plugins] : [];
}
function isOrchestrionPlugin(plugin) {
	const name = plugin?.name;
	return typeof name === "string" && ORCHESTRION_PLUGIN_NAMES.includes(name);
}
Object.defineProperty(exports, "createBugTrackNitroModule", {
	enumerable: true,
	get: function() {
		return createBugTrackNitroModule;
	}
});
Object.defineProperty(exports, "onNitroBundlerConfig", {
	enumerable: true,
	get: function() {
		return onNitroBundlerConfig;
	}
});

//# sourceMappingURL=module.js.map