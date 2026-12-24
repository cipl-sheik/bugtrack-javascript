const require_runtime = require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let fs = require("fs");
let module$1 = require("module");
let path = require("path");
const require_buildLogger = require("./buildLogger.js");
const require_diagnosticsChannelInjection = require("./diagnosticsChannelInjection.js");
const require_getBuildPluginOptions = require("./getBuildPluginOptions.js");
const require_sourceMapOptions = require("./sourceMapOptions.js");
const require_createRouteManifest = require("./manifest/createRouteManifest.js");
let _bugtrack_server_utils_orchestrion_webpack = require("@bugtrack/server-utils/orchestrion/webpack");
const require_util = require("./util.js");
const require_release = require("./withBugTrackConfig/release.js");
const require_tunnel = require("./withBugTrackConfig/tunnel.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/webpack.ts
let showedMissingGlobalErrorWarningMsg = false;
/**
* Construct the function which will be used as the nextjs config's `webpack` value.
*
* Sets:
*   - `devtool`, to ensure high-quality sourcemaps are generated
*   - `entry`, to include user's bugtrack config files (where `BugTrack.init` is called) in the build
*   - `plugins`, to add BugTrackWebpackPlugin
*
* @param userNextConfig The user's existing nextjs config, as passed to `withBugTrackConfig`
* @param userBugTrackOptions The user's BugTrackWebpackPlugin config, as passed to `withBugTrackConfig`
* @returns The function to set as the nextjs config's `webpack` value
*/
function constructWebpackConfigFunction({ userNextConfig = {}, userBugTrackOptions = {}, releaseName, routeManifest, nextJsVersion, useRunAfterProductionCompileHook, sourceMapUploadStepRuns, vercelCronsConfigResult }) {
	return function newWebpackFunction(incomingConfig, buildContext) {
		const { isServer, dev: isDev, dir: projectDir } = buildContext;
		const logger = require_buildLogger.getBuildLogger(userBugTrackOptions.silent);
		const runtime = isServer ? buildContext.nextRuntime === "edge" ? "edge" : "server" : "client";
		const pageExtensions = userNextConfig.pageExtensions || require_util.DEFAULT_PAGE_EXTENSIONS;
		const dotPrefixedPageExtensions = pageExtensions.map((ext) => `.${ext}`);
		const pageExtensionRegex = pageExtensions.map(_bugtrack_core.escapeStringForRegex).join("|");
		const nextVersion = nextJsVersion || require_util.getNextjsVersion();
		const { major } = (0, _bugtrack_core.parseSemver)(nextVersion || "");
		const instrumentationFile = getInstrumentationFile(projectDir, dotPrefixedPageExtensions.concat([".ts", ".js"]));
		if (runtime !== "client") warnAboutDeprecatedConfigFiles(projectDir, instrumentationFile, runtime, userBugTrackOptions.silent);
		if (runtime === "server") {
			if (major && major >= 15) warnAboutMissingOnRequestErrorHandler(instrumentationFile, userBugTrackOptions.silent);
		}
		let rawNewConfig = { ...incomingConfig };
		if ("webpack" in userNextConfig && typeof userNextConfig.webpack === "function") rawNewConfig = userNextConfig.webpack(rawNewConfig, buildContext);
		const newConfig = setUpModuleRules(rawNewConfig);
		const { strategy: cronsStrategy, config: cronsConfig } = vercelCronsConfigResult;
		const vercelCronsConfigForGlobal = cronsStrategy === "spans" ? cronsConfig : void 0;
		const vercelCronsConfigForWrapper = cronsStrategy === "wrapper" ? cronsConfig : void 0;
		addValueInjectionLoader({
			newConfig,
			userNextConfig,
			userBugTrackOptions,
			buildContext,
			releaseName,
			routeManifest,
			nextJsVersion,
			vercelCronsConfig: vercelCronsConfigForGlobal
		});
		addOtelWarningIgnoreRule(newConfig);
		let pagesDirPath;
		const maybePagesDirPath = path.join(projectDir, "pages");
		const maybeSrcPagesDirPath = path.join(projectDir, "src", "pages");
		if (fs.existsSync(maybePagesDirPath) && fs.lstatSync(maybePagesDirPath).isDirectory()) pagesDirPath = maybePagesDirPath;
		else if (fs.existsSync(maybeSrcPagesDirPath) && fs.lstatSync(maybeSrcPagesDirPath).isDirectory()) pagesDirPath = maybeSrcPagesDirPath;
		let appDirPath;
		const maybeAppDirPath = path.join(projectDir, "app");
		const maybeSrcAppDirPath = path.join(projectDir, "src", "app");
		if (fs.existsSync(maybeAppDirPath) && fs.lstatSync(maybeAppDirPath).isDirectory()) appDirPath = maybeAppDirPath;
		else if (fs.existsSync(maybeSrcAppDirPath) && fs.lstatSync(maybeSrcAppDirPath).isDirectory()) appDirPath = maybeSrcAppDirPath;
		const apiRoutesPath = pagesDirPath ? path.join(pagesDirPath, "api") : void 0;
		const middlewareLocationFolder = pagesDirPath ? path.join(pagesDirPath, "..") : appDirPath ? path.join(appDirPath, "..") : projectDir;
		const staticWrappingLoaderOptions = {
			appDir: appDirPath,
			pagesDir: pagesDirPath,
			pageExtensionRegex,
			excludeServerRoutes: userBugTrackOptions.webpack?.excludeServerRoutes,
			nextjsRequestAsyncStorageModulePath: getRequestAsyncStorageModuleLocation(projectDir, rawNewConfig.resolve?.modules),
			isDev,
			silent: userBugTrackOptions.silent
		};
		const normalizeLoaderResourcePath = (resourcePath) => {
			let absoluteResourcePath;
			if (path.isAbsolute(resourcePath)) absoluteResourcePath = resourcePath;
			else absoluteResourcePath = path.join(projectDir, resourcePath);
			return path.normalize(absoluteResourcePath);
		};
		const isPageResource = (resourcePath) => {
			const normalizedAbsoluteResourcePath = normalizeLoaderResourcePath(resourcePath);
			return pagesDirPath !== void 0 && normalizedAbsoluteResourcePath.startsWith(pagesDirPath + path.sep) && !normalizedAbsoluteResourcePath.startsWith(apiRoutesPath + path.sep) && dotPrefixedPageExtensions.some((ext) => normalizedAbsoluteResourcePath.endsWith(ext));
		};
		const isApiRouteResource = (resourcePath) => {
			const normalizedAbsoluteResourcePath = normalizeLoaderResourcePath(resourcePath);
			return normalizedAbsoluteResourcePath.startsWith(apiRoutesPath + path.sep) && dotPrefixedPageExtensions.some((ext) => normalizedAbsoluteResourcePath.endsWith(ext));
		};
		const possibleMiddlewareLocations = pageExtensions.flatMap((middlewareFileEnding) => {
			return [path.join(middlewareLocationFolder, `middleware.${middlewareFileEnding}`), path.join(middlewareLocationFolder, `proxy.${middlewareFileEnding}`)];
		});
		const isMiddlewareResource = (resourcePath) => {
			const normalizedAbsoluteResourcePath = normalizeLoaderResourcePath(resourcePath);
			return possibleMiddlewareLocations.includes(normalizedAbsoluteResourcePath);
		};
		const isServerComponentResource = (resourcePath) => {
			const normalizedAbsoluteResourcePath = normalizeLoaderResourcePath(resourcePath);
			return appDirPath !== void 0 && normalizedAbsoluteResourcePath.startsWith(appDirPath + path.sep) && !!normalizedAbsoluteResourcePath.match(new RegExp(`[\\\\/](page|layout|loading|head|not-found)\\.(${pageExtensionRegex})$`));
		};
		const isRouteHandlerResource = (resourcePath) => {
			const normalizedAbsoluteResourcePath = normalizeLoaderResourcePath(resourcePath);
			return appDirPath !== void 0 && normalizedAbsoluteResourcePath.startsWith(appDirPath + path.sep) && !!normalizedAbsoluteResourcePath.match(new RegExp(`[\\\\/]route\\.(${pageExtensionRegex})$`));
		};
		const deprecatedServerFunctions = userBugTrackOptions.webpack?.autoInstrumentServerFunctions ?? true;
		const autoInstrument = userBugTrackOptions.autoInstrument === void 0 ? {
			serverFunctions: deprecatedServerFunctions,
			middleware: deprecatedServerFunctions && (userBugTrackOptions.webpack?.autoInstrumentMiddleware ?? true),
			appDirectory: userBugTrackOptions.webpack?.autoInstrumentAppDirectory ?? true
		} : (0, _bugtrack_bundler_plugins_core.resolveAutoInstrument)(userBugTrackOptions.autoInstrument, {
			serverFunctions: true,
			middleware: true,
			appDirectory: true
		});
		if (isServer && autoInstrument.serverFunctions) {
			newConfig.module.rules.unshift({
				test: isPageResource,
				use: [{
					loader: path.resolve(__dirname, "loaders", "wrappingLoader.js"),
					options: {
						...staticWrappingLoaderOptions,
						wrappingTargetKind: "page"
					}
				}]
			});
			newConfig.module.rules.unshift({
				test: isApiRouteResource,
				use: [{
					loader: path.resolve(__dirname, "loaders", "wrappingLoader.js"),
					options: {
						...staticWrappingLoaderOptions,
						vercelCronsConfig: vercelCronsConfigForWrapper,
						wrappingTargetKind: "api-route"
					}
				}]
			});
		}
		const canWrapStandaloneMiddleware = userNextConfig.output !== "standalone" || !major || major < 16;
		if (isServer && autoInstrument.middleware && canWrapStandaloneMiddleware) newConfig.module.rules.unshift({
			test: isMiddlewareResource,
			use: [{
				loader: path.resolve(__dirname, "loaders", "wrappingLoader.js"),
				options: {
					...staticWrappingLoaderOptions,
					wrappingTargetKind: "middleware"
				}
			}]
		});
		if (isServer && autoInstrument.appDirectory) {
			newConfig.module.rules.unshift({
				test: isServerComponentResource,
				use: [{
					loader: path.resolve(__dirname, "loaders", "wrappingLoader.js"),
					options: {
						...staticWrappingLoaderOptions,
						wrappingTargetKind: "server-component"
					}
				}]
			});
			newConfig.module.rules.unshift({
				test: isRouteHandlerResource,
				use: [{
					loader: path.resolve(__dirname, "loaders", "wrappingLoader.js"),
					options: {
						...staticWrappingLoaderOptions,
						wrappingTargetKind: "route-handler"
					}
				}]
			});
		}
		if (appDirPath) {
			if (!pageExtensions.map((extension) => `global-error.${extension}`).some((globalErrorFile) => fs.existsSync(path.join(appDirPath, globalErrorFile))) && !showedMissingGlobalErrorWarningMsg && !process.env.BUGTRACK_SUPPRESS_GLOBAL_ERROR_HANDLER_FILE_WARNING) {
				logger.log("[@bugtrack/nextjs] It seems like you don't have a global error handler set up. It is recommended that you add a 'global-error.js' file with BugTrack instrumentation so that React rendering errors are reported to BugTrack. Read more: https://docs.bugtrack.io/platforms/javascript/guides/nextjs/manual-setup/#react-render-errors-in-app-router (you can suppress this warning by setting BUGTRACK_SUPPRESS_GLOBAL_ERROR_HANDLER_FILE_WARNING=1 as environment variable)");
				showedMissingGlobalErrorWarningMsg = true;
			}
		}
		if (!isServer) {
			const origEntryProperty = newConfig.entry;
			newConfig.entry = async () => addBugTrackToClientEntryProperty(origEntryProperty, buildContext, userBugTrackOptions.silent);
			const clientBugTrackConfigFileName = getClientBugTrackConfigFile(projectDir);
			if (clientBugTrackConfigFileName) logger.warn(`[@bugtrack/nextjs] DEPRECATION WARNING: It is recommended renaming your \`${clientBugTrackConfigFileName}\` file, or moving its content to \`instrumentation-client.ts\`. When using Turbopack \`${clientBugTrackConfigFileName}\` will no longer work. Read more about the \`instrumentation-client.ts\` file: https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client`);
		}
		const isStaticExport = userNextConfig?.output === "export";
		if (!(isDev || isStaticExport && isServer)) {
			const { bugtrackWebpackPlugin } = (0, _bugtrack_core_server.loadModule)("@bugtrack/bundler-plugins/webpack", module) ?? {};
			if (bugtrackWebpackPlugin) {
				if (require_sourceMapOptions.bugtrackEnablesSourceMaps(userBugTrackOptions, sourceMapUploadStepRuns)) {
					if (!newConfig.devtool) {
						_bugtrack_core.debug.log(`[@bugtrack/nextjs] Automatically enabling source map generation for ${runtime} build.`);
						if (isServer) newConfig.devtool = "source-map";
						else newConfig.devtool = "hidden-source-map";
					}
					if (!isServer && require_sourceMapOptions.getDeleteSourceMapsOption(userBugTrackOptions) === void 0) {
						_bugtrack_core.debug.warn(require_sourceMapOptions.SDK_DELETES_SOURCE_MAPS_MESSAGE);
						require_sourceMapOptions.setSdkDeletesSourceMaps(userBugTrackOptions);
					}
				}
				newConfig.plugins = newConfig.plugins || [];
				const { config: userNextConfig, dir, nextRuntime } = buildContext;
				const buildTool = isServer ? nextRuntime === "edge" ? "webpack-edge" : "webpack-nodejs" : "webpack-client";
				const projectDir = require_getBuildPluginOptions.normalizePathForGlob(dir);
				const distDir = require_getBuildPluginOptions.normalizePathForGlob(userNextConfig.distDir ?? ".next");
				const distDirAbsPath = path.posix.join(projectDir, distDir);
				const bugtrackWebpackPluginInstance = bugtrackWebpackPlugin(require_getBuildPluginOptions.getBuildPluginOptions({
					bugtrackBuildOptions: userBugTrackOptions,
					releaseName,
					distDirAbsPath,
					buildTool,
					useRunAfterProductionCompileHook
				}));
				bugtrackWebpackPluginInstance._name = "bugtrack-webpack-plugin";
				newConfig.plugins.push(bugtrackWebpackPluginInstance);
			}
		}
		setupTreeshakingFromConfig(userBugTrackOptions, newConfig, buildContext);
		if (runtime === "server" && userBugTrackOptions.buildTimeInstrumentation !== false) {
			newConfig.plugins = newConfig.plugins || [];
			newConfig.plugins.push((0, _bugtrack_server_utils_orchestrion_webpack.bugtrackOrchestrionWebpackPlugin)());
			prependOrchestrionRuntimeExternals(newConfig);
		}
		return newConfig;
	};
}
/**
* Modify the webpack `entry` property so that the code in `bugtrack.client.config.js` is
* included in the the necessary bundles.
*
* @param currentEntryProperty The value of the property before BugTrack code has been injected
* @param buildContext Object passed by nextjs containing metadata about the build
* @returns The value which the new `entry` property (which will be a function) will return (TODO: this should return
* the function, rather than the function's return value)
*/
async function addBugTrackToClientEntryProperty(currentEntryProperty, buildContext, silent) {
	const { dir: projectDir, dev: isDevMode } = buildContext;
	const newEntryProperty = typeof currentEntryProperty === "function" ? await currentEntryProperty() : { ...currentEntryProperty };
	const clientBugTrackConfigFileName = getClientBugTrackConfigFile(projectDir);
	const instrumentationClientFileName = getInstrumentationClientFile(projectDir);
	const filesToInject = [];
	if (clientBugTrackConfigFileName) filesToInject.push(`./${clientBugTrackConfigFileName}`);
	if (instrumentationClientFileName) filesToInject.push(`./${instrumentationClientFileName}`);
	for (const entryPointName in newEntryProperty) if (entryPointName === "pages/_app" || entryPointName === "main-app") addFilesToWebpackEntryPoint(newEntryProperty, entryPointName, filesToInject, isDevMode, silent);
	return newEntryProperty;
}
/**
* Gets the content of the user's instrumentation file
*/
function getInstrumentationFile(projectDir, dotPrefixedExtensions) {
	const paths = dotPrefixedExtensions.flatMap((extension) => [["src", `instrumentation${extension}`], [`instrumentation${extension}`]]);
	for (const pathSegments of paths) try {
		return fs.readFileSync(path.resolve(projectDir, ...pathSegments), { encoding: "utf-8" });
	} catch {}
	return null;
}
/**
* Make sure the instrumentation file has a `onRequestError` Handler
*/
function warnAboutMissingOnRequestErrorHandler(instrumentationFile, silent) {
	if (instrumentationFile && !instrumentationFile.includes("onRequestError")) require_buildLogger.getBuildLogger(silent).warn("[@bugtrack/nextjs] Could not find `onRequestError` hook in instrumentation file. This indicates outdated configuration of the BugTrack SDK. Use `BugTrack.captureRequestError` to instrument the `onRequestError` hook: https://docs.bugtrack.io/platforms/javascript/guides/nextjs/manual-setup/#errors-from-nested-react-server-components");
}
/**
* Searches for old `bugtrack.(server|edge).config.ts` files and Next.js instrumentation hooks and warns if there are "old"
* config files and no signs of them inside the instrumentation hook.
*
* @param projectDir The root directory of the project, where config files would be located
* @param platform Either "server" or "edge", so that we know which file to look for
*/
function warnAboutDeprecatedConfigFiles(projectDir, instrumentationFile, platform, silent) {
	if (instrumentationFile && (instrumentationFile.includes("@bugtrack/") || instrumentationFile.match(/bugtrack\.(server|edge)\.config(\.(ts|js))?/))) return;
	for (const filename of [`bugtrack.${platform}.config.ts`, `bugtrack.${platform}.config.js`]) if (fs.existsSync(path.resolve(projectDir, filename))) require_buildLogger.getBuildLogger(silent).warn(`[@bugtrack/nextjs] It appears you've configured a \`${filename}\` file. Please ensure to put this file's content into the \`register()\` function of a Next.js instrumentation file instead. To ensure correct functionality of the SDK, \`BugTrack.init\` must be called inside of an instrumentation file. Learn more about setting up an instrumentation file in Next.js: https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation. You can safely delete the \`${filename}\` file afterward.`);
}
/**
* Searches for a `bugtrack.client.config.ts|js` file and returns its file name if it finds one. (ts being prioritized)
*
* @param projectDir The root directory of the project, where config files would be located
*/
function getClientBugTrackConfigFile(projectDir) {
	for (const filename of ["bugtrack.client.config.ts", "bugtrack.client.config.js"]) if (fs.existsSync(path.resolve(projectDir, filename))) return filename;
}
/**
* Searches for a `instrumentation-client.ts|js` file and returns its file name if it finds one. (ts being prioritized)
*
* @param projectDir The root directory of the project, where config files would be located
*/
function getInstrumentationClientFile(projectDir) {
	for (const pathParts of [
		["src", "instrumentation-client.js"],
		["src", "instrumentation-client.ts"],
		["instrumentation-client.js"],
		["instrumentation-client.ts"]
	]) if (fs.existsSync(path.resolve(projectDir, ...pathParts))) return path.join(...pathParts);
}
/**
* Add files to a specific element of the given `entry` webpack config property.
*
* @param entryProperty The existing `entry` config object
* @param entryPointName The key where the file should be injected
* @param filesToInsert An array of paths to the injected files
*/
function addFilesToWebpackEntryPoint(entryProperty, entryPointName, filesToInsert, isDevMode, silent) {
	const currentEntryPoint = entryProperty[entryPointName];
	let newEntryPoint = currentEntryPoint;
	if (typeof currentEntryPoint === "string" || Array.isArray(currentEntryPoint)) {
		newEntryPoint = Array.isArray(currentEntryPoint) ? currentEntryPoint : [currentEntryPoint];
		if (newEntryPoint.some((entry) => filesToInsert.includes(entry))) return;
		if (isDevMode) newEntryPoint.push(...filesToInsert);
		else newEntryPoint.unshift(...filesToInsert);
	} else if (typeof currentEntryPoint === "object" && "import" in currentEntryPoint) {
		const currentImportValue = currentEntryPoint.import;
		const newImportValue = Array.isArray(currentImportValue) ? currentImportValue : [currentImportValue];
		if (newImportValue.some((entry) => filesToInsert.includes(entry))) return;
		if (isDevMode) newImportValue.push(...filesToInsert);
		else newImportValue.unshift(...filesToInsert);
		newEntryPoint = {
			...currentEntryPoint,
			import: newImportValue
		};
	} else require_buildLogger.getBuildLogger(silent).error("BugTrack Logger [Error]:", `Could not inject SDK initialization code into entry point ${entryPointName}, as its current value is not in a recognized format.\n`, "Expected: string | Array<string> | { [key:string]: any, import: string | Array<string> }\n", `Got: ${currentEntryPoint}`);
	if (newEntryPoint) entryProperty[entryPointName] = newEntryPoint;
}
/**
* Ensure that `newConfig.module.rules` exists. Modifies the given config in place but also returns it in order to
* change its type.
*
* @param newConfig A webpack config object which may or may not contain `module` and `module.rules`
* @returns The same object, with an empty `module.rules` array added if necessary
*/
function setUpModuleRules(newConfig) {
	newConfig.module = {
		...newConfig.module,
		rules: [...newConfig.module?.rules || []]
	};
	return newConfig;
}
/**
* Adds loaders to inject values on the global object based on user configuration.
*/
function addValueInjectionLoader({ newConfig, userNextConfig, userBugTrackOptions, buildContext, releaseName, routeManifest, nextJsVersion, vercelCronsConfig }) {
	const assetPrefix = userNextConfig.assetPrefix || userNextConfig.basePath || "";
	const shouldCreateRelease = userBugTrackOptions.release?.create !== false;
	const releaseToInject = releaseName && shouldCreateRelease ? releaseName : void 0;
	const isomorphicValues = {
		...require_tunnel.getTunnelRouteInjectedValues(userNextConfig, userBugTrackOptions),
		BUGTRACK_RELEASE: releaseToInject && !buildContext.dev ? { id: releaseToInject } : void 0,
		_bugtrackBasePath: userNextConfig.basePath,
		_bugtrackNextJsVersion: nextJsVersion
	};
	const serverValues = {
		...isomorphicValues,
		_bugtrackRelease: releaseName,
		_bugtrackRouteManifest: JSON.stringify(routeManifest),
		_bugtrackRewriteFramesDistDir: userNextConfig.distDir?.replace(/\\/g, "\\\\") || ".next",
		_bugtrackVercelCronsConfig: vercelCronsConfig ? JSON.stringify(vercelCronsConfig) : void 0,
		_bugtrackDeterministicPrerenders: userBugTrackOptions.deterministicPrerenders ? "true" : void 0
	};
	const clientValues = {
		...isomorphicValues,
		BUGTRACK_RELEASE: require_release.shouldInjectReleaseIntoClient(userNextConfig, userBugTrackOptions) ? isomorphicValues.BUGTRACK_RELEASE : void 0,
		_bugtrackRewriteFramesAssetPrefixPath: assetPrefix ? new URL(assetPrefix, "http://dogs.are.great").pathname.replace(/\/$/, "") : "",
		_bugtrackAssetPrefix: userNextConfig.assetPrefix,
		_bugtrackExperimentalThirdPartyOriginStackFrames: userBugTrackOptions._experimental?.thirdPartyOriginStackFrames ? "true" : void 0,
		_bugtrackRouteManifest: JSON.stringify(routeManifest && require_createRouteManifest.getClientRouteManifest(routeManifest))
	};
	if (buildContext.isServer) newConfig.module.rules.push({
		test: /(src[\\/])?instrumentation.(js|ts)/,
		use: [{
			loader: path.resolve(__dirname, "loaders/valueInjectionLoader.js"),
			options: { values: serverValues }
		}]
	});
	else newConfig.module.rules.push({
		test: /(?:bugtrack\.client\.config\.(jsx?|tsx?)|(?:src[\\/])?instrumentation-client\.(js|ts))$/,
		use: [{
			loader: path.resolve(__dirname, "loaders/valueInjectionLoader.js"),
			options: { values: clientValues }
		}]
	});
}
function resolveNextPackageDirFromDirectory(basedir) {
	try {
		return path.dirname((0, module$1.createRequire)(`${basedir}/`).resolve("next/package.json"));
	} catch {
		return;
	}
}
const POTENTIAL_REQUEST_ASYNC_STORAGE_LOCATIONS = [
	"next/dist/client/components/request-async-storage.external.js",
	"next/dist/server/app-render/work-unit-async-storage.external.js",
	"next/dist/client/components/work-unit-async-storage.external.js"
];
function getRequestAsyncStorageModuleLocation(webpackContextDir, webpackResolvableModuleLocations) {
	if (webpackResolvableModuleLocations === void 0) return;
	const absoluteWebpackResolvableModuleLocations = webpackResolvableModuleLocations.map((loc) => path.resolve(webpackContextDir, loc));
	for (const webpackResolvableLocation of absoluteWebpackResolvableModuleLocations) {
		const nextPackageDir = resolveNextPackageDirFromDirectory(webpackResolvableLocation);
		if (nextPackageDir) {
			const asyncLocalStorageLocation = POTENTIAL_REQUEST_ASYNC_STORAGE_LOCATIONS.find((loc) => fs.existsSync(path.join(nextPackageDir, "..", loc)));
			if (asyncLocalStorageLocation) return asyncLocalStorageLocation;
		}
	}
}
function addOtelWarningIgnoreRule(newConfig) {
	const ignoreRules = [
		(warning, compilation) => {
			try {
				if (!warning.module) return false;
				const isDependencyThatMayRaiseCriticalDependencyMessage = /@opentelemetry\/instrumentation/.test(warning.module.readableIdentifier(compilation.requestShortener)) || /@prisma\/instrumentation/.test(warning.module.readableIdentifier(compilation.requestShortener));
				const isCriticalDependencyMessage = /Critical dependency/.test(warning.message);
				return isDependencyThatMayRaiseCriticalDependencyMessage && isCriticalDependencyMessage;
			} catch {
				return false;
			}
		},
		{
			module: /@opentelemetry\/instrumentation/,
			message: /Critical dependency/
		},
		{
			module: /@prisma\/instrumentation/,
			message: /Critical dependency/
		},
		{
			module: /require-in-the-middle/,
			message: /Critical dependency/
		}
	];
	if (newConfig.ignoreWarnings === void 0) newConfig.ignoreWarnings = ignoreRules;
	else if (Array.isArray(newConfig.ignoreWarnings)) newConfig.ignoreWarnings.push(...ignoreRules);
}
/**
* Prepends {@link externalizeOrchestrionRuntimePackages} to `newConfig.externals`, ahead of
* Next.js's own externals handler, so the orchestrion runtime packages stay external even where
* `serverExternalPackages` can't keep them so. See that function's docs for why this is necessary.
*/
function prependOrchestrionRuntimeExternals(newConfig) {
	const existingExternals = newConfig.externals;
	if (Array.isArray(existingExternals)) existingExternals.unshift(require_diagnosticsChannelInjection.externalizeOrchestrionRuntimePackages);
	else if (existingExternals === void 0) newConfig.externals = [require_diagnosticsChannelInjection.externalizeOrchestrionRuntimePackages];
	else newConfig.externals = [require_diagnosticsChannelInjection.externalizeOrchestrionRuntimePackages, existingExternals];
}
/**
* Returns whether the client and the server builds exclude tracing through `excludeTracing`.
*/
function getExcludeTracing(userBugTrackOptions = {}) {
	return (0, _bugtrack_core.resolveExcludeTracing)(userBugTrackOptions.bundleSizeOptimizations?.excludeTracing ?? userBugTrackOptions.webpack?.treeshake?.removeTracing);
}
/**
* Returns whether the build replaces `__BUGTRACK_TRACING__` with `false` for the given runtime, through
* `excludeTracing` or a define the user set themselves. Without a runtime, whether it does so for any runtime.
*/
function isTracingExcludedAtBuildTime(userNextConfig, userBugTrackOptions = {}, runtime) {
	const excludeTracing = getExcludeTracing(userBugTrackOptions);
	const excludedByOption = runtime ? excludeTracing[runtime] : excludeTracing.client || excludeTracing.server;
	const excludedOnServerByUser = userNextConfig.compiler?.defineServer?.__BUGTRACK_TRACING__ === false;
	return excludedByOption || userNextConfig.compiler?.define?.__BUGTRACK_TRACING__ === false || runtime !== "client" && excludedOnServerByUser;
}
/**
* Returns the tree-shaking flags to define for the given runtime, based on the user's configuration. Without a
* runtime, the flags that apply to every runtime.
* https://docs.bugtrack.io/platforms/javascript/guides/nextjs/configuration/tree-shaking/
*/
function getTreeshakeDefines(userBugTrackOptions, runtime) {
	const defines = {};
	const bundleSizeOptimizations = userBugTrackOptions.bundleSizeOptimizations;
	const treeshake = userBugTrackOptions.webpack?.treeshake;
	if (bundleSizeOptimizations?.excludeDebugStatements ?? treeshake?.removeDebugLogging) defines.__BUGTRACK_DEBUG__ = false;
	const excludeTracing = getExcludeTracing(userBugTrackOptions);
	if (runtime ? excludeTracing[runtime] : excludeTracing.client && excludeTracing.server) defines.__BUGTRACK_TRACING__ = false;
	if (bundleSizeOptimizations?.excludeReplayIframe ?? treeshake?.excludeReplayIframe) defines.__RRWEB_EXCLUDE_IFRAME__ = true;
	if (bundleSizeOptimizations?.excludeReplayShadowDom ?? treeshake?.excludeReplayShadowDOM) defines.__RRWEB_EXCLUDE_SHADOW_DOM__ = true;
	if (bundleSizeOptimizations?.excludeReplayWorker ?? treeshake?.excludeReplayCompressionWorker) defines.__BUGTRACK_EXCLUDE_REPLAY_WORKER__ = true;
	return defines;
}
/**
* Sets up the tree-shaking flags based on the user's configuration.
*/
function setupTreeshakingFromConfig(userBugTrackOptions, newConfig, buildContext) {
	const defines = getTreeshakeDefines(userBugTrackOptions, buildContext.isServer ? "server" : "client");
	newConfig.plugins = newConfig.plugins || [];
	if (Object.keys(defines).length > 0) newConfig.plugins.push(new buildContext.webpack.DefinePlugin(defines));
}
exports.constructWebpackConfigFunction = constructWebpackConfigFunction;
exports.getExcludeTracing = getExcludeTracing;
exports.getTreeshakeDefines = getTreeshakeDefines;
exports.isTracingExcludedAtBuildTime = isTracingExcludedAtBuildTime;

//# sourceMappingURL=webpack.js.map