const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let node_fs = require("node:fs");
let node_path = require("node:path");
node_fs = require_runtime.__toESM(node_fs);
node_path = require_runtime.__toESM(node_path);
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
	const [serverDirName] = node_path.relative(publicDir, keptServerDir).split(node_path.sep);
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
	return node_path.relative(process.cwd(), directory).split(node_path.sep).join("/") || ".";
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
	await (0, _bugtrack_bundler_plugins_core.createBugTrackBuildPluginManager)(deletionOptions, {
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
	const publicFiles = (await (0, _bugtrack_bundler_plugins_core.globFiles)(sdkFilesToDeleteAfterUpload)).filter((file) => isInDirectory(file, publicDir));
	await Promise.all(publicFiles.map(async (file) => {
		logDebug(options, `Deleting ${file} before Nitro bundles the server.`);
		await node_fs.promises.rm(file, { force: true }).catch((error) => logDebug(options, `Could not delete ${file}.`, error));
	}));
}
function logDebug(options, ...messages) {
	if (options.debug) console.log("[BugTrack]", ...messages);
}
function isInDirectory(file, directory) {
	const relativePath = node_path.relative(directory, file);
	return relativePath !== "" && relativePath !== ".." && !relativePath.startsWith(`..${node_path.sep}`) && !node_path.isAbsolute(relativePath);
}
exports.applyNitroSourceMapSettings = applyNitroSourceMapSettings;
exports.deletePublicSourceMaps = deletePublicSourceMaps;
exports.deleteSourceMapsAfterBuild = deleteSourceMapsAfterBuild;
exports.getFallbackFilesToDelete = getFallbackFilesToDelete;
exports.isViteBuilder = isViteBuilder;
exports.logBugTrackEnabledSourceMaps = logBugTrackEnabledSourceMaps;
exports.withClientSourceMapDeletion = withClientSourceMapDeletion;
exports.withoutSourceMapDeletion = withoutSourceMapDeletion;

//# sourceMappingURL=sourceMapDeletion.js.map