const require_runtime = require("../../_virtual/loaders/_rolldown/runtime.js");
let _rollup_plugin_commonjs = require("@rollup/plugin-commonjs");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let path = require("path");
let rollup = require("rollup");
_rollup_plugin_commonjs = require_runtime.__toESM(_rollup_plugin_commonjs);
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/loaders/wrappingLoader.ts
const BUGTRACK_WRAPPER_MODULE_NAME = "bugtrack-wrapper-module";
const WRAPPING_TARGET_MODULE_NAME = "__BUGTRACK_WRAPPING_TARGET_FILE__.cjs";
const apiWrapperTemplatePath = path.resolve(__dirname, "..", "templates", "apiWrapperTemplate.js");
const apiWrapperTemplateCode = fs.readFileSync(apiWrapperTemplatePath, { encoding: "utf8" });
const pageWrapperTemplatePath = path.resolve(__dirname, "..", "templates", "pageWrapperTemplate.js");
const pageWrapperTemplateCode = fs.readFileSync(pageWrapperTemplatePath, { encoding: "utf8" });
const middlewareWrapperTemplatePath = path.resolve(__dirname, "..", "templates", "middlewareWrapperTemplate.js");
const middlewareWrapperTemplateCode = fs.readFileSync(middlewareWrapperTemplatePath, { encoding: "utf8" });
let showedMissingAsyncStorageModuleWarning = false;
const serverComponentWrapperTemplatePath = path.resolve(__dirname, "..", "templates", "serverComponentWrapperTemplate.js");
const serverComponentWrapperTemplateCode = fs.readFileSync(serverComponentWrapperTemplatePath, { encoding: "utf8" });
const routeHandlerWrapperTemplatePath = path.resolve(__dirname, "..", "templates", "routeHandlerWrapperTemplate.js");
const routeHandlerWrapperTemplateCode = fs.readFileSync(routeHandlerWrapperTemplatePath, { encoding: "utf8" });
/**
* Replace the loaded file with a wrapped version the original file. In the wrapped version, the original file is loaded,
* any data-fetching functions (`getInitialProps`, `getStaticProps`, and `getServerSideProps`) or API routes it contains
* are wrapped, and then everything is re-exported.
*/
function wrappingLoader(userCode, userModuleSourceMap) {
	const { pagesDir, appDir, pageExtensionRegex, excludeServerRoutes = [], wrappingTargetKind, vercelCronsConfig, nextjsRequestAsyncStorageModulePath, isDev, silent } = "getOptions" in this ? this.getOptions() : this.query;
	this.async();
	let templateCode;
	if (wrappingTargetKind === "page" || wrappingTargetKind === "api-route") {
		if (pagesDir === void 0) {
			this.callback(null, userCode, userModuleSourceMap);
			return;
		}
		const parameterizedPagesRoute = path.relative(pagesDir, this.resourcePath).replace(/\\/g, "/").replace(/(.*)/, "/$1").replace(new RegExp(`\\.(${pageExtensionRegex})`), "").replace(/\/index$/, "").replace(/^$/, "/");
		if ((0, _bugtrack_core.stringMatchesSomePattern)(parameterizedPagesRoute, excludeServerRoutes, true)) {
			this.callback(null, userCode, userModuleSourceMap);
			return;
		}
		if (wrappingTargetKind === "page") templateCode = pageWrapperTemplateCode;
		else if (wrappingTargetKind === "api-route") templateCode = apiWrapperTemplateCode;
		else throw new Error(`Invariant: Could not get template code of unknown kind "${wrappingTargetKind}"`);
		templateCode = templateCode.replace(/__VERCEL_CRONS_CONFIGURATION__/g, (0, _bugtrack_core.stringifyForCodeInjection)(vercelCronsConfig));
		templateCode = templateCode.replace(/__ROUTE__/g, parameterizedPagesRoute.replace(/\\/g, "\\\\"));
	} else if (wrappingTargetKind === "server-component" || wrappingTargetKind === "route-handler") {
		if (appDir === void 0) {
			this.callback(null, userCode, userModuleSourceMap);
			return;
		}
		const parameterizedPagesRoute = path.relative(appDir, this.resourcePath).replace(/\\/g, "/").replace(/(.*)/, "/$1").replace(/\/[^/]+\.(js|ts|jsx|tsx)$/, "").replace(/^$/, "/");
		if ((0, _bugtrack_core.stringMatchesSomePattern)(parameterizedPagesRoute, excludeServerRoutes, true)) {
			this.callback(null, userCode, userModuleSourceMap);
			return;
		}
		if (userCode.includes("__next_internal_client_entry_do_not_use__")) {
			this.callback(null, userCode, userModuleSourceMap);
			return;
		}
		if (wrappingTargetKind === "server-component") templateCode = serverComponentWrapperTemplateCode;
		else templateCode = `${routeHandlerWrapperTemplateCode}\nexport { default } from '__BUGTRACK_WRAPPING_TARGET_FILE__';\n`;
		if (nextjsRequestAsyncStorageModulePath !== void 0) templateCode = templateCode.replace(/__BUGTRACK_NEXTJS_REQUEST_ASYNC_STORAGE_SHIM__/g, nextjsRequestAsyncStorageModulePath);
		else {
			if (!showedMissingAsyncStorageModuleWarning && !silent) {
				console.warn("[@bugtrack/nextjs] The BugTrack SDK could not access the 'RequestAsyncStorage' module. Certain features may not work. There is nothing you can do to fix this yourself, but future SDK updates may resolve this.");
				showedMissingAsyncStorageModuleWarning = true;
			}
			templateCode = templateCode.replace(/__BUGTRACK_NEXTJS_REQUEST_ASYNC_STORAGE_SHIM__/g, "@bugtrack/nextjs/async-storage-shim");
		}
		templateCode = templateCode.replace(/__ROUTE__/g, parameterizedPagesRoute.replace(/\\/g, "\\\\"));
		const componentTypeMatch = path.posix.normalize(path.relative(appDir, this.resourcePath)).replace(/\\/g, "/").match(new RegExp(`(?:^|/)?([^/]+)\\.(?:${pageExtensionRegex})$`));
		if (componentTypeMatch?.[1]) {
			let componentType;
			switch (componentTypeMatch[1]) {
				case "page":
					componentType = "Page";
					break;
				case "layout":
					componentType = "Layout";
					break;
				case "head":
					componentType = "Head";
					break;
				case "not-found":
					componentType = "Not-found";
					break;
				case "loading":
					componentType = "Loading";
					break;
				default: componentType = "Unknown";
			}
			templateCode = templateCode.replace(/__COMPONENT_TYPE__/g, componentType);
		} else templateCode = templateCode.replace(/__COMPONENT_TYPE__/g, "Unknown");
	} else if (wrappingTargetKind === "middleware") templateCode = middlewareWrapperTemplateCode;
	else throw new Error(`Invariant: Could not get template code of unknown kind "${wrappingTargetKind}"`);
	templateCode = templateCode.replace(/__BUGTRACK_WRAPPING_TARGET_FILE__/g, WRAPPING_TARGET_MODULE_NAME);
	wrapUserCode(templateCode, userCode, userModuleSourceMap, isDev, this.resourcePath).then(({ code: wrappedCode, map: wrappedCodeSourceMap }) => {
		this.callback(null, wrappedCode, wrappedCodeSourceMap);
	}).catch((err) => {
		if (!silent) console.warn(`[@bugtrack/nextjs] Could not instrument ${this.resourcePath}. An error occurred while auto-wrapping:\n${err}`);
		this.callback(null, userCode, userModuleSourceMap);
	});
}
/**
* Use Rollup to process the proxy module code, in order to split its `export * from '<wrapped file>'` call into
* individual exports (which nextjs seems to need).
*
* Wraps provided user code (located under the import defined via WRAPPING_TARGET_MODULE_NAME) with provided wrapper
* code. Under the hood, this function uses rollup to bundle the modules together. Rollup is convenient for us because
* it turns `export * from '<wrapped file>'` (which Next.js doesn't allow) into individual named exports.
*
* Note: This function may throw in case something goes wrong while bundling.
*
* @param wrapperCode The wrapper module code
* @param userModuleCode The user module code
* @param userModuleSourceMap The source map for the user module
* @param isDev Whether we're in development mode (affects sourcemap generation)
* @param userModulePath The absolute path to the user's original module (for sourcemap accuracy)
* @returns The wrapped user code and a source map that describes the transformations done by this function
*/
async function wrapUserCode(wrapperCode, userModuleCode, userModuleSourceMap, isDev, userModulePath) {
	const wrap = (withDefaultExport) => (0, rollup.rollup)({
		input: BUGTRACK_WRAPPER_MODULE_NAME,
		plugins: [{
			name: "virtualize-bugtrack-wrapper-modules",
			resolveId: (id) => {
				if (id === BUGTRACK_WRAPPER_MODULE_NAME || id === WRAPPING_TARGET_MODULE_NAME) return id;
				return null;
			},
			load(id) {
				if (id === BUGTRACK_WRAPPER_MODULE_NAME) return withDefaultExport ? wrapperCode : wrapperCode.replace("export { default } from", "export {} from");
				if (id !== WRAPPING_TARGET_MODULE_NAME) return null;
				if (!isDev || !userModulePath) return {
					code: userModuleCode,
					map: userModuleSourceMap
				};
				const userSources = userModuleSourceMap?.sources;
				if (Array.isArray(userSources)) return {
					code: userModuleCode,
					map: {
						...userModuleSourceMap,
						sources: userSources.map((source, index) => index === 0 ? userModulePath : source)
					}
				};
				return {
					code: userModuleCode,
					map: {
						version: 3,
						sources: [userModulePath],
						sourcesContent: [userModuleCode],
						mappings: ""
					}
				};
			}
		}, (0, _rollup_plugin_commonjs.default)({
			sourceMap: true,
			strictRequires: true,
			ignoreDynamicRequires: true,
			ignore() {
				return true;
			}
		})],
		external: (sourceId) => sourceId !== BUGTRACK_WRAPPER_MODULE_NAME && sourceId !== WRAPPING_TARGET_MODULE_NAME,
		context: "this",
		makeAbsoluteExternalsRelative: false,
		onwarn: (_warning, _warn) => {}
	});
	let rollupBuild;
	try {
		rollupBuild = await wrap(true);
	} catch (e) {
		if (e?.code === "MISSING_EXPORT") rollupBuild = await wrap(false);
		else throw e;
	}
	return (await rollupBuild.generate({
		format: "esm",
		sourcemap: isDev ? "inline" : "hidden",
		sourcemapPathTransform: isDev ? (relativeSourcePath) => {
			if (userModulePath?.endsWith(relativeSourcePath)) return userModulePath;
			return relativeSourcePath;
		} : void 0
	})).output[0];
}
exports.default = wrappingLoader;

//# sourceMappingURL=wrappingLoader.js.map