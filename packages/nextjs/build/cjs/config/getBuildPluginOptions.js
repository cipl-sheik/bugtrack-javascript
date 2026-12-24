const require_runtime = require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let path = require("path");
const require_buildLogger = require("./buildLogger.js");
const require_sourceMapOptions = require("./sourceMapOptions.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/getBuildPluginOptions.ts
const LOGGER_PREFIXES = {
	"webpack-nodejs": "[@bugtrack/nextjs - Node.js]",
	"webpack-edge": "[@bugtrack/nextjs - Edge]",
	"webpack-client": "[@bugtrack/nextjs - Client]",
	"after-production-compile-webpack": "[@bugtrack/nextjs - After Production Compile (Webpack)]",
	"after-production-compile-turbopack": "[@bugtrack/nextjs - After Production Compile (Turbopack)]"
};
const FILE_PATTERNS = {
	SERVER: {
		GLOB: "server/**",
		PATH: "server"
	},
	SERVERLESS: "serverless/**",
	STATIC_CHUNKS: {
		GLOB: "static/chunks/**",
		PATH: "static/chunks"
	},
	STATIC_IMMUTABLE_CHUNKS: {
		GLOB: "static/immutable/chunks/**",
		PATH: "static/immutable/chunks"
	},
	STATIC_CHUNKS_PAGES: {
		GLOB: "static/chunks/pages/**",
		PATH: "static/chunks/pages"
	},
	STATIC_CHUNKS_APP: {
		GLOB: "static/chunks/app/**",
		PATH: "static/chunks/app"
	},
	MAIN_CHUNKS: "static/chunks/main-*",
	FRAMEWORK_CHUNKS: "static/chunks/framework-*",
	FRAMEWORK_CHUNKS_DOT: "static/chunks/framework.*",
	POLYFILLS_CHUNKS: "static/chunks/polyfills-*",
	WEBPACK_CHUNKS: "static/chunks/webpack-*",
	PAGE_CLIENT_REFERENCE_MANIFEST: "**/page_client-reference-manifest.js",
	SERVER_REFERENCE_MANIFEST: "**/server-reference-manifest.js",
	NEXT_FONT_MANIFEST: "**/next-font-manifest.js",
	MIDDLEWARE_BUILD_MANIFEST: "**/middleware-build-manifest.js",
	INTERCEPTION_ROUTE_REWRITE_MANIFEST: "**/interception-route-rewrite-manifest.js",
	ROUTE_CLIENT_REFERENCE_MANIFEST: "**/route_client-reference-manifest.js",
	MIDDLEWARE_REACT_LOADABLE_MANIFEST: "**/middleware-react-loadable-manifest.js"
};
const SOURCEMAP_EXTENSIONS = [
	"*.js.map",
	"*.mjs.map",
	"*.cjs.map",
	"*.css.map"
];
function getExcludeTracingForBuildTool(bugtrackBuildOptions, buildTool) {
	const { client, server } = (0, _bugtrack_core.resolveExcludeTracing)(bugtrackBuildOptions.bundleSizeOptimizations?.excludeTracing);
	if (buildTool === "webpack-client") return client;
	if (buildTool === "webpack-nodejs" || buildTool === "webpack-edge") return server;
	return client && server;
}
/**
* Normalizes Windows paths to POSIX format for glob patterns
*/
function normalizePathForGlob(distPath) {
	return distPath.replace(/\\/g, "/");
}
/**
* These functions are used to get the correct pattern for the sourcemap upload based on the build tool and the usage context
* -> Direct CLI invocation handles file paths better than glob patterns
*/
function getServerPattern({ useDirectoryPath = false }) {
	return useDirectoryPath ? FILE_PATTERNS.SERVER.PATH : FILE_PATTERNS.SERVER.GLOB;
}
function getStaticChunksPattern({ useDirectoryPath = false }) {
	return useDirectoryPath ? FILE_PATTERNS.STATIC_CHUNKS.PATH : FILE_PATTERNS.STATIC_CHUNKS.GLOB;
}
function getStaticChunksPagesPattern({ useDirectoryPath = false }) {
	return useDirectoryPath ? FILE_PATTERNS.STATIC_CHUNKS_PAGES.PATH : FILE_PATTERNS.STATIC_CHUNKS_PAGES.GLOB;
}
function getStaticChunksAppPattern({ useDirectoryPath = false }) {
	return useDirectoryPath ? FILE_PATTERNS.STATIC_CHUNKS_APP.PATH : FILE_PATTERNS.STATIC_CHUNKS_APP.GLOB;
}
/**
* Creates file patterns for source map uploads based on build tool and options
*/
function createSourcemapUploadAssetPatterns(normalizedDistPath, buildTool, widenClientFileUpload = false) {
	const assets = [];
	if (buildTool.startsWith("after-production-compile")) {
		assets.push(path.posix.join(normalizedDistPath, getServerPattern({ useDirectoryPath: true })));
		if (buildTool === "after-production-compile-turbopack") {
			const staticChunksPath = path.posix.join(normalizedDistPath, getStaticChunksPattern({ useDirectoryPath: true }));
			const immutableChunksPath = path.posix.join(normalizedDistPath, FILE_PATTERNS.STATIC_IMMUTABLE_CHUNKS.PATH);
			for (const chunksPath of [staticChunksPath, immutableChunksPath]) if (fs.existsSync(chunksPath)) assets.push(chunksPath);
		} else if (widenClientFileUpload) assets.push(path.posix.join(normalizedDistPath, getStaticChunksPattern({ useDirectoryPath: true })));
		else assets.push(path.posix.join(normalizedDistPath, getStaticChunksPagesPattern({ useDirectoryPath: true })), path.posix.join(normalizedDistPath, getStaticChunksAppPattern({ useDirectoryPath: true })));
	} else if (buildTool === "webpack-nodejs" || buildTool === "webpack-edge") assets.push(path.posix.join(normalizedDistPath, getServerPattern({ useDirectoryPath: false })), path.posix.join(normalizedDistPath, FILE_PATTERNS.SERVERLESS));
	else if (buildTool === "webpack-client") {
		if (widenClientFileUpload) assets.push(path.posix.join(normalizedDistPath, getStaticChunksPattern({ useDirectoryPath: false })));
		else assets.push(path.posix.join(normalizedDistPath, getStaticChunksPagesPattern({ useDirectoryPath: false })), path.posix.join(normalizedDistPath, getStaticChunksAppPattern({ useDirectoryPath: false })));
	}
	return assets;
}
/**
* Creates ignore patterns for source map uploads
*/
function createSourcemapUploadIgnorePattern(normalizedDistPath, widenClientFileUpload = false) {
	const ignore = [];
	if (!widenClientFileUpload) ignore.push(path.posix.join(normalizedDistPath, FILE_PATTERNS.MAIN_CHUNKS));
	ignore.push(path.posix.join(normalizedDistPath, FILE_PATTERNS.FRAMEWORK_CHUNKS), path.posix.join(normalizedDistPath, FILE_PATTERNS.FRAMEWORK_CHUNKS_DOT), path.posix.join(normalizedDistPath, FILE_PATTERNS.POLYFILLS_CHUNKS), path.posix.join(normalizedDistPath, FILE_PATTERNS.WEBPACK_CHUNKS), FILE_PATTERNS.PAGE_CLIENT_REFERENCE_MANIFEST, FILE_PATTERNS.SERVER_REFERENCE_MANIFEST, FILE_PATTERNS.NEXT_FONT_MANIFEST, FILE_PATTERNS.MIDDLEWARE_BUILD_MANIFEST, FILE_PATTERNS.INTERCEPTION_ROUTE_REWRITE_MANIFEST, FILE_PATTERNS.ROUTE_CLIENT_REFERENCE_MANIFEST, FILE_PATTERNS.MIDDLEWARE_REACT_LOADABLE_MANIFEST);
	return ignore;
}
/**
* Creates file patterns for deletion after the source map upload that runs after the production compile.
* The webpack plugin removes the maps of webpack builds itself (see `sdkDeleteSourceMaps`).
*/
function createFilesToDeleteAfterUploadPattern(normalizedDistPath, buildTool, deleteSourcemapsAfterUpload) {
	if (!deleteSourcemapsAfterUpload || !buildTool.startsWith("after-production-compile")) return;
	return SOURCEMAP_EXTENSIONS.map((ext) => path.posix.join(normalizedDistPath, "static", "**", ext));
}
/**
* Whether the webpack plugin removes the source maps of this compiler from the build output.
*/
function shouldWebpackPluginDeleteSourcemaps(buildTool, deleteSourcemapsAfterUpload, userFilesToDeleteAfterUpload, useRunAfterProductionCompileHook = false) {
	return buildTool === "webpack-client" && !useRunAfterProductionCompileHook && userFilesToDeleteAfterUpload === void 0 && deleteSourcemapsAfterUpload;
}
/**
* Determines if sourcemap uploads should be skipped
*/
function shouldSkipSourcemapUpload(buildTool, useRunAfterProductionCompileHook = false) {
	return useRunAfterProductionCompileHook && buildTool.startsWith("webpack");
}
/**
* Source rewriting function for webpack sources
*/
function rewriteWebpackSources(source) {
	return source.replace(/^webpack:\/\/(?:_N_E\/)?/, "");
}
/**
* Creates release configuration
*/
function createReleaseConfig(releaseName, bugtrackBuildOptions) {
	if (releaseName !== void 0) return {
		inject: false,
		name: releaseName,
		create: bugtrackBuildOptions.release?.create,
		finalize: bugtrackBuildOptions.release?.finalize,
		dist: bugtrackBuildOptions.release?.dist,
		vcsRemote: bugtrackBuildOptions.release?.vcsRemote,
		setCommits: bugtrackBuildOptions.release?.setCommits,
		deploy: bugtrackBuildOptions.release?.deploy
	};
	return {
		inject: false,
		create: false,
		finalize: false
	};
}
/**
* Merges default ignore patterns with user-provided ignore patterns.
* User patterns are appended to the defaults to ensure internal Next.js
* files are always ignored while allowing users to add additional patterns.
*/
function mergeIgnorePatterns(defaultPatterns, userPatterns) {
	if (!userPatterns) return defaultPatterns;
	const userPatternsArray = Array.isArray(userPatterns) ? userPatterns : [userPatterns];
	return [...defaultPatterns, ...userPatternsArray];
}
/**
* Get BugTrack Build Plugin options for both webpack and turbopack builds.
* These options can be used in two ways:
* 1. The options can be built in a single operation after the production build completes
* 2. The options can be built in multiple operations, one for each webpack build
*/
function getBuildPluginOptions({ bugtrackBuildOptions, releaseName, distDirAbsPath, buildTool, useRunAfterProductionCompileHook }) {
	const logger = require_buildLogger.getBuildLogger(bugtrackBuildOptions.silent);
	const normalizedDistDirAbsPath = normalizePathForGlob(distDirAbsPath);
	const loggerPrefix = LOGGER_PREFIXES[buildTool];
	const widenClientFileUpload = bugtrackBuildOptions.widenClientFileUpload ?? false;
	const userSourcemaps = bugtrackBuildOptions.sourcemaps;
	const deleteSourcemapsAfterUpload = require_sourceMapOptions.getDeleteSourceMapsOption(bugtrackBuildOptions) ?? false;
	const userFilesReplaceDeletion = userSourcemaps?.delete !== true;
	const sourcemapUploadAssets = createSourcemapUploadAssetPatterns(normalizedDistDirAbsPath, buildTool, widenClientFileUpload);
	const finalIgnorePatterns = mergeIgnorePatterns(createSourcemapUploadIgnorePattern(normalizedDistDirAbsPath, widenClientFileUpload), bugtrackBuildOptions.sourcemaps?.ignore);
	const userFilesToDeleteAfterUpload = bugtrackBuildOptions.sourcemaps?.filesToDeleteAfterUpload;
	if (bugtrackBuildOptions.debug && userFilesToDeleteAfterUpload !== void 0 && userFilesReplaceDeletion) logger.debug("[@bugtrack/nextjs] Skipping auto-deletion of source maps as user has provided filesToDeleteAfterUpload:", userFilesToDeleteAfterUpload);
	const filesToDeleteAfterUpload = require_sourceMapOptions.mergeFilesToDeleteAfterUpload(createFilesToDeleteAfterUploadPattern(normalizedDistDirAbsPath, buildTool, deleteSourcemapsAfterUpload), userFilesToDeleteAfterUpload, userFilesReplaceDeletion);
	const skipSourcemapsUpload = shouldSkipSourcemapUpload(buildTool, useRunAfterProductionCompileHook);
	const webpackPluginDeletesSourcemaps = buildTool.startsWith("webpack") ? shouldWebpackPluginDeleteSourcemaps(buildTool, deleteSourcemapsAfterUpload, userFilesReplaceDeletion ? userFilesToDeleteAfterUpload : void 0, useRunAfterProductionCompileHook) : void 0;
	return {
		applicationKey: buildTool === "webpack-nodejs" || buildTool === "webpack-edge" ? void 0 : bugtrackBuildOptions.applicationKey,
		authToken: bugtrackBuildOptions.authToken,
		autoInstrument: bugtrackBuildOptions.autoInstrument,
		headers: bugtrackBuildOptions.headers,
		org: bugtrackBuildOptions.org,
		project: bugtrackBuildOptions.project,
		telemetry: bugtrackBuildOptions.telemetry,
		debug: bugtrackBuildOptions.debug,
		errorHandler: bugtrackBuildOptions.errorHandler,
		reactComponentAnnotation: buildTool.startsWith("after-production-compile") ? void 0 : {
			...bugtrackBuildOptions.reactComponentAnnotation,
			...bugtrackBuildOptions.webpack?.reactComponentAnnotation
		},
		silent: bugtrackBuildOptions.silent,
		url: bugtrackBuildOptions.bugtrackUrl,
		sourcemaps: {
			...require_sourceMapOptions.getSourceMapFeatureOptions(userSourcemaps, skipSourcemapsUpload),
			rewriteSources: bugtrackBuildOptions.sourcemaps?.rewriteSources ?? rewriteWebpackSources,
			assets: bugtrackBuildOptions.sourcemaps?.assets ?? sourcemapUploadAssets,
			ignore: finalIgnorePatterns,
			sdkFilesToDeleteAfterUpload: filesToDeleteAfterUpload,
			sdkDeleteSourceMaps: webpackPluginDeletesSourcemaps,
			resolveSourceMap: bugtrackBuildOptions.sourcemaps?.resolveSourceMap
		},
		release: createReleaseConfig(releaseName, bugtrackBuildOptions),
		bundleSizeOptimizations: {
			...bugtrackBuildOptions.bundleSizeOptimizations,
			excludeTracing: getExcludeTracingForBuildTool(bugtrackBuildOptions, buildTool)
		},
		moduleMetadata: bugtrackBuildOptions.moduleMetadata,
		_metaOptions: {
			loggerPrefixOverride: loggerPrefix,
			telemetry: { metaFramework: "nextjs" }
		}
	};
}
exports.getBuildPluginOptions = getBuildPluginOptions;
exports.normalizePathForGlob = normalizePathForGlob;

//# sourceMappingURL=getBuildPluginOptions.js.map