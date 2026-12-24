import { getDisabledSourcemapsOptions, resolveAutoInstrument, warnOnIgnoredAutoInstrumentOption } from "@bugtrack/bundler-plugins/core";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from "@bugtrack/core";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/vite";
import * as fs from "fs";
import { createRequire } from "module";
import * as path from "path";
import { bugtrackCloudflareNodeWarningPlugin, bugtrackCloudflareVitePlugin } from "./cloudflare.js";
import { buildReleaseSnippet, getRuntimeRelease, makeServerReleaseVitePlugin } from "./release.js";
import { BUGTRACK_MIDDLEWARE_MODULE, SERVER_INIT_IMPORT, makeServerInitVitePlugin } from "./serverInit.js";
import { buildClientSnippet, buildSdkInitFileImportSnippet, buildServerSnippet } from "./snippets.js";
import { _getUpdatedSourceMapSettings, hasEnvironmentSourceMapSetting } from "./sourceMaps.js";
import { TUNNEL_OPTIONS_IMPORT, getAstroTunnelOptions, makeTunnelOptionsVitePlugin } from "./tunnel.js";
// src/integration/index.ts
const PKG_NAME = "@bugtrack/astro";
const bugtrackAstro = (options = {}) => {
	return {
		name: PKG_NAME,
		hooks: { "astro:config:setup": async ({ updateConfig, injectScript, addMiddleware, config, command, logger }) => {
			const env = process.env;
			const { enabled, clientInitPath, serverInitPath, autoInstrument, autoInstrumentation, sourcemaps, release, buildTimeInstrumentation, bundleSizeOptimizations, applicationKey, moduleMetadata, debug, org, project, authToken, bugtrackUrl, headers, telemetry, silent, errorHandler } = options;
			warnOnRemovedBuildOptions(options, ["unstable_bugtrackVitePluginOptions", "sourceMapsUploadOptions"], (message) => logger.warn(message));
			warnOnConflictingSourceMapOptions(sourcemaps, (message) => logger.warn(message));
			if (autoInstrument !== void 0 && autoInstrumentation?.requestHandler !== void 0) warnOnIgnoredAutoInstrumentOption("autoInstrumentation.requestHandler", "autoInstrument.requestHandler", (message) => logger.warn(message));
			const sdkEnabled = {
				client: typeof enabled === "boolean" ? enabled : enabled?.client ?? true,
				server: typeof enabled === "boolean" ? enabled : enabled?.server ?? true
			};
			const shouldUploadSourcemaps = (sdkEnabled.client || sdkEnabled.server) && resolveSourceMapsFeatures(sourcemaps).legacyDisable !== true;
			const runtimeRelease = shouldUploadSourcemaps && command !== "dev" ? getRuntimeRelease(release) : void 0;
			if (shouldUploadSourcemaps && command !== "dev") {
				const buildState = { writesCloudflareWorker: false };
				const sourceMapState = { sdkEnabled: false };
				const sdkEnabledSourceMaps = (environment) => sourceMapState.sdkEnabled && !hasEnvironmentSourceMapSetting(config, environment);
				const sdkDeleteSourceMaps = sourcemaps?.delete === void 0 && sourcemaps?.filesToDeleteAfterUpload === void 0 ? (environment) => sdkEnabledSourceMaps(environment) && !buildState.writesCloudflareWorker ? true : void 0 : void 0;
				const bugtrackPlugins = bugtrackVitePlugin({
					applicationKey,
					moduleMetadata,
					org: org ?? env.BUGTRACK_ORG,
					project: project ?? env.BUGTRACK_PROJECT,
					authToken: authToken ?? env.BUGTRACK_AUTH_TOKEN,
					autoInstrument,
					url: bugtrackUrl ?? env.BUGTRACK_URL,
					headers,
					telemetry: telemetry ?? true,
					silent: silent ?? false,
					errorHandler,
					_metaOptions: { telemetry: { metaFramework: "astro" } },
					debug: debug ?? false,
					release: runtimeRelease ? {
						...release,
						name: runtimeRelease,
						inject: false
					} : release,
					sourcemaps: {
						...sourcemaps,
						assets: sourcemaps?.assets ?? getSourcemapsAssetsGlobs(config),
						sdkDeleteSourceMaps
					},
					bundleSizeOptimizations: { ...bundleSizeOptimizations }
				});
				const computedSourceMapSettings = _getUpdatedSourceMapSettings(config, options, logger);
				sourceMapState.sdkEnabled = computedSourceMapSettings.previousUserSourceMapSetting === "unset" && computedSourceMapSettings.updatedSourceMapSetting === "hidden";
				updateConfig({ vite: {
					...computedSourceMapSettings.updatedSourceMapSetting === void 0 ? {} : { build: { sourcemap: computedSourceMapSettings.updatedSourceMapSetting } },
					plugins: [
						makeViteBuildStatePlugin(buildState),
						bugtrackPlugins,
						...runtimeRelease ? [makeServerReleaseVitePlugin(runtimeRelease)] : []
					]
				} });
			} else if (sdkEnabled.server && command !== "dev") updateConfig({ vite: { plugins: [bugtrackVitePlugin(getDisabledSourcemapsOptions({ debug }))] } });
			runtimeRelease && injectScript("head-inline", buildReleaseSnippet(runtimeRelease));
			const tunnelOptions = getAstroTunnelOptions(config);
			if (tunnelOptions) updateConfig({ vite: { plugins: [makeTunnelOptionsVitePlugin(tunnelOptions)] } });
			const tunnelOptionsImport = tunnelOptions ? TUNNEL_OPTIONS_IMPORT : "";
			if (sdkEnabled.client) {
				const pathToClientInit = clientInitPath ? path.resolve(clientInitPath) : findDefaultSdkInitFile("client");
				if (pathToClientInit) {
					debug && logger.info(`Using ${pathToClientInit} for client init.`);
					injectScript("page", tunnelOptionsImport + buildSdkInitFileImportSnippet(pathToClientInit));
				} else {
					debug && logger.info("Using default client init.");
					injectScript("page", tunnelOptionsImport + buildClientSnippet(options, !!runtimeRelease));
				}
			}
			const isCloudflare = config?.adapter?.name?.startsWith("@astrojs/cloudflare");
			const isCloudflareWorkers = isCloudflare && !isCloudflarePages();
			const usesCloudflareVitePlugin = isCloudflareWorkers && hasCloudflareVitePlugin(config);
			if (sdkEnabled.server && (!isCloudflare || isCloudflareWorkers) && !usesCloudflareVitePlugin) updateConfig({ vite: { plugins: [bugtrackOrchestrionPlugin({ buildTimeInstrumentation })] } });
			if (isCloudflare) try {
				createRequire(`${process.cwd()}/`).resolve("@bugtrack/cloudflare");
			} catch {
				logger.error("You are using the Cloudflare adapter but `@bugtrack/cloudflare` is not installed. Please install the `@bugtrack/cloudflare` package in your project.");
				process.exit(1);
			}
			let serverInitSnippet = "";
			if (sdkEnabled.server) {
				const pathToServerInit = serverInitPath ? path.resolve(serverInitPath) : findDefaultSdkInitFile("server");
				if (pathToServerInit) {
					debug && logger.info(`Using ${pathToServerInit} for server init.`);
					serverInitSnippet = tunnelOptionsImport + buildSdkInitFileImportSnippet(pathToServerInit);
				} else if (!usesCloudflareVitePlugin) {
					debug && logger.info("Using default server init.");
					serverInitSnippet = tunnelOptionsImport + buildServerSnippet(options || {});
				}
				if (serverInitSnippet) {
					updateConfig({ vite: { plugins: [makeServerInitVitePlugin(serverInitSnippet, { injectIntoEntry: !isCloudflare })] } });
					injectScript("page-ssr", SERVER_INIT_IMPORT);
				}
				if (isCloudflareWorkers && command !== "dev") {
					debug && logger.info("Adding Cloudflare Vite plugin to wrap Worker entry with withBugTrack.");
					updateConfig({ vite: { plugins: usesCloudflareVitePlugin ? [bugtrackCloudflareNodeWarningPlugin()] : [bugtrackCloudflareNodeWarningPlugin(), bugtrackCloudflareVitePlugin({ importServerInit: !!pathToServerInit })] } });
				} else if (isCloudflare) updateConfig({ vite: {
					plugins: command !== "dev" ? [bugtrackCloudflareNodeWarningPlugin(), bugtrackCloudflareVitePlugin({ importServerInit: !!pathToServerInit })] : [bugtrackCloudflareNodeWarningPlugin()],
					ssr: { noExternal: ["@bugtrack/astro", "@bugtrack/node"] }
				} });
			}
			const isSSR = config && (config.output === "server" || config.output === "hybrid" || !!config.adapter);
			const { requestHandler } = autoInstrument === void 0 ? { requestHandler: autoInstrumentation?.requestHandler ?? true } : resolveAutoInstrument(autoInstrument, { requestHandler: true });
			const shouldAddMiddleware = sdkEnabled.server && requestHandler;
			if (isSSR && shouldAddMiddleware) addMiddleware({
				order: "pre",
				entrypoint: serverInitSnippet && !isCloudflareWorkers ? BUGTRACK_MIDDLEWARE_MODULE : "@bugtrack/astro/middleware"
			});
		} }
	};
};
/**
* Records what the SDK needs to know about each Vite build. Its `config` hook runs before the one
* of the BugTrack plugin, which reads `buildState` there.
*/
function makeViteBuildStatePlugin(buildState) {
	return {
		name: "bugtrack-astro-vite-build-state",
		apply: "build",
		enforce: "post",
		config(viteConfig) {
			buildState.writesCloudflareWorker = /(?:^|[\\/])_worker\.js[\\/]*$/.test(viteConfig.build?.outDir ?? "");
		}
	};
}
const CLOUDFLARE_VITE_PLUGIN_NAME_PREFIX = "bugtrack-cloudflare-";
/**
* Whether the user added `bugtrackCloudflareVitePlugin()` from `@bugtrack/cloudflare/vite`. It is
* detected by name because importing it here would load `@bugtrack/cloudflare` and `wrangler` for
* every Astro app.
*/
function hasCloudflareVitePlugin(config) {
	const pending = [config.vite?.plugins];
	while (pending.length > 0) {
		const plugin = pending.pop();
		if (Array.isArray(plugin)) pending.push(...plugin);
		else if (typeof plugin === "object" && plugin !== null && String(plugin.name).startsWith(CLOUDFLARE_VITE_PLUGIN_NAME_PREFIX)) return true;
	}
	return false;
}
const possibleFileExtensions = [
	"ts",
	"js",
	"tsx",
	"jsx",
	"mjs",
	"cjs",
	"mts"
];
function findDefaultSdkInitFile(type) {
	const cwd = process.cwd();
	return possibleFileExtensions.map((e) => path.resolve(path.join(cwd, `bugtrack.${type}.config.${e}`))).find((filename) => fs.existsSync(filename));
}
/**
* Detects if the project is a Cloudflare Pages project by checking for
* `pages_build_output_dir` in the wrangler configuration file.
*
* Cloudflare Pages projects use `pages_build_output_dir` while Workers projects
* use `assets.directory` or `main` fields instead.
*/
function isCloudflarePages() {
	const cwd = process.cwd();
	for (const configFile of [
		"wrangler.jsonc",
		"wrangler.json",
		"wrangler.toml"
	]) {
		const configPath = path.join(cwd, configFile);
		if (!fs.existsSync(configPath)) continue;
		const content = fs.readFileSync(configPath, "utf-8");
		if (configFile.endsWith(".toml")) return /^\s*pages_build_output_dir\s*=/m.test(content);
		return /"pages_build_output_dir"\s*:/.test(content);
	}
	return false;
}
function getSourcemapsAssetsGlobs(config) {
	const outDirGlob = getOutDirGlob(config);
	return [`${outDirGlob}/**/*`, `${outDirGlob}/**/.prerender/**/*`];
}
function getOutDirGlob(config) {
	if (config.adapter?.name?.startsWith("@astrojs/vercel")) return "{.vercel,dist}";
	const outDirPathname = config.outDir && path.resolve(config.outDir.pathname);
	const rootDirName = path.resolve(config.root?.pathname || process.cwd());
	if (outDirPathname) return path.relative(rootDirName, outDirPathname);
	return "dist";
}
export { bugtrackAstro };

//# sourceMappingURL=index.js.map