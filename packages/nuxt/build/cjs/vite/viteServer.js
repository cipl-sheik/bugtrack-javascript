let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
const require_publicFiles = require("./publicFiles.js");
const require_utils = require("./utils.js");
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
	const moduleDirResolver = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href);
	const configPath = (0, _nuxt_kit.createResolver)(nuxt.options.rootDir).resolve(serverConfigFile);
	const metaTagsPath = moduleDirResolver.resolve("./runtime/vite-server");
	const importPaths = [
		require_utils.addRuntimeFlagsTemplate(() => require_publicFiles.getLayerPublicFilePaths(nuxt)).dst,
		configPath,
		metaTagsPath
	];
	let isConfigBundled = false;
	(0, _nuxt_kit.addVitePlugin)(bugtrackServerEntryPlugin(importPaths, () => {
		isConfigBundled = true;
	}), { client: false });
	(0, _nuxt_kit.addPlugin)({
		src: moduleDirResolver.resolve("./runtime/plugins/render-error.server"),
		mode: "server"
	});
	if (moduleOptions.buildTimeInstrumentation !== false) (0, _nuxt_kit.addVitePlugin)({
		...(0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)(),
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
					code: `${importPaths.map((path) => `import ${(0, _bugtrack_core.stringifyForCodeInjection)(path)};`).join("")}${code}`,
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
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn(`[BugTrack] ${message}`);
	});
}
exports.setupViteServer = setupViteServer;

//# sourceMappingURL=viteServer.js.map