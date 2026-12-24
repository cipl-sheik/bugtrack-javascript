const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let path = require("path");
let _bugtrack_server_utils_orchestrion_webpack = require("@bugtrack/server-utils/orchestrion/webpack");
const require_buildLogger = require("../buildLogger.js");
const require_util = require("../util.js");
const require_webpack = require("../webpack.js");
const require_tunnel = require("../withBugTrackConfig/tunnel.js");
const require_generateValueInjectionRules = require("./generateValueInjectionRules.js");
path = require_runtime.__toESM(path);
// src/config/turbopack/constructTurbopackConfig.ts
/**
* Construct a Turbopack config object from a Next.js config object and a Turbopack options object.
*
* @param userNextConfig - The Next.js config object.
* @param userBugTrackOptions - The BugTrack build options object.
* @param routeManifest - The route manifest object.
* @param nextJsVersion - The Next.js version.
* @param vercelCronsConfig - The Vercel crons configuration from vercel.json.
* @param releaseName - The release that `withBugTrackConfig` resolved for this build.
* @returns The Turbopack config object.
*/
function constructTurbopackConfig({ userNextConfig, userBugTrackOptions, routeManifest, nextJsVersion, vercelCronsConfig, releaseName }) {
	const shouldEnableNativeDebugIds = (require_util.supportsNativeDebugIds(nextJsVersion ?? "") && userNextConfig?.turbopack?.debugIds) ?? (0, _bugtrack_core.resolveSourceMapsFeatures)(userBugTrackOptions?.sourcemaps).injectDebugIds;
	const newConfig = {
		...userNextConfig.turbopack,
		...shouldEnableNativeDebugIds ? { debugIds: true } : {}
	};
	const valueInjectionRules = require_generateValueInjectionRules.generateValueInjectionRules({
		routeManifest,
		nextJsVersion,
		tunnelRouteValues: require_tunnel.getTunnelRouteInjectedValues(userNextConfig, userBugTrackOptions),
		vercelCronsConfig,
		releaseName,
		distDirName: userNextConfig.distDir?.replace(/\\/g, "\\\\") || ".next",
		basePath: userNextConfig.basePath,
		deterministicPrerenders: userBugTrackOptions?.deterministicPrerenders
	});
	for (const { matcher, rule } of valueInjectionRules) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
		matcher,
		rule
	});
	const applicationKey = userBugTrackOptions?.applicationKey;
	if (applicationKey && nextJsVersion && require_util.supportsTurbopackRuleCondition(nextJsVersion)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
		matcher: "*.{ts,tsx,js,jsx,mjs,cjs}",
		rule: {
			condition: { all: [
				"browser",
				{ not: { path: /next\/dist\/build\/polyfills/ } },
				...userBugTrackOptions?.applicationKeyExcludeDependencies ? [{ not: "foreign" }] : []
			] },
			loaders: [{
				loader: path.resolve(__dirname, "..", "loaders", "moduleMetadataInjectionLoader.js"),
				options: { applicationKey }
			}]
		}
	});
	const reactComponentAnnotation = {
		...userBugTrackOptions?.reactComponentAnnotation,
		...userBugTrackOptions?._experimental?.turbopackReactComponentAnnotation
	};
	if (reactComponentAnnotation.enabled) {
		if (nextJsVersion && require_util.supportsTurbopackRuleCondition(nextJsVersion)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
			matcher: "*.{tsx,jsx}",
			rule: {
				condition: { not: "foreign" },
				loaders: [{
					loader: path.resolve(__dirname, "..", "loaders", "componentAnnotationLoader.js"),
					options: { ignoredComponents: reactComponentAnnotation.ignoredComponents ?? [] }
				}]
			}
		});
		else require_buildLogger.getBuildLogger(userBugTrackOptions?.silent).warn(`[@bugtrack/nextjs] \`reactComponentAnnotation\` is enabled but React component annotation requires Next.js 16+ on Turbopack builds${nextJsVersion ? ` (detected ${nextJsVersion})` : ""}. Your components will not be annotated.`);
	}
	if (require_webpack.isTracingExcludedAtBuildTime(userNextConfig, userBugTrackOptions)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
		matcher: "**/node_modules/**/@bugtrack/*/build/**/esm/**/*.js",
		rule: { loaders: [path.resolve(__dirname, "..", "loaders", "defineIntegrationLoader.js")] }
	});
	newConfig.rules = maybeAddOrchestrionRule(newConfig.rules, userBugTrackOptions, nextJsVersion);
	return newConfig;
}
/**
* Adds the orchestrion code-transform loader rule unless build-time instrumentation is turned off.
*/
function maybeAddOrchestrionRule(rules, userBugTrackOptions, nextJsVersion) {
	if (userBugTrackOptions?.buildTimeInstrumentation === false || !nextJsVersion || !require_util.supportsTurbopackRuleCondition(nextJsVersion)) return rules;
	const importHelperPath = (0, _bugtrack_server_utils_orchestrion_webpack.resolveOrchestrionRuntimeRequest)("@bugtrack/server-utils");
	const filePatternsByPackage = /* @__PURE__ */ new Map();
	for (const { module } of (0, _bugtrack_server_utils_orchestrion_webpack.getBugTrackInstrumentations)()) {
		const patterns = filePatternsByPackage.get(module.name) ?? /* @__PURE__ */ new Set();
		filePatternsByPackage.set(module.name, patterns);
		if (typeof module.filePath === "string") patterns.add((0, _bugtrack_core.escapeStringForRegex)(module.filePath));
		else {
			const { source } = module.filePath;
			patterns.add(source.startsWith("^") ? source.slice(1) : ".*");
		}
	}
	return safelyAddTurbopackRule(rules, {
		matcher: "*.{js,mjs,cjs}",
		rule: {
			condition: { all: ["node", { path: new RegExp(`node_modules/(?:${Array.from(filePatternsByPackage, ([name, patterns]) => `${(0, _bugtrack_core.escapeStringForRegex)(name)}/(?:${Array.from(patterns).join("|")})`).join("|")})$`) }] },
			loaders: [{
				loader: (0, _bugtrack_server_utils_orchestrion_webpack.getOrchestrionLoaderPath)(),
				options: {
					instrumentations: (0, _bugtrack_server_utils_orchestrion_webpack.serializeInstrumentations)((0, _bugtrack_server_utils_orchestrion_webpack.getBugTrackInstrumentations)()),
					...importHelperPath ? { importHelperPath } : {}
				}
			}]
		}
	});
}
/**
* Safely add a Turbopack rule to the existing rules.
*
* @param existingRules - The existing rules.
* @param matcher - The matcher for the rule.
* @param rule - The rule to add.
* @returns The updated rules object.
*/
function safelyAddTurbopackRule(existingRules, { matcher, rule }) {
	if (!existingRules) return { [matcher]: rule };
	if (existingRules[matcher]) {
		_bugtrack_core.debug.log(`[@bugtrack/nextjs] - Turbopack rule already exists for ${matcher}. Please remove it from your Next.js config in order for BugTrack to work properly.`);
		return existingRules;
	}
	return {
		...existingRules,
		[matcher]: rule
	};
}
exports.constructTurbopackConfig = constructTurbopackConfig;
exports.safelyAddTurbopackRule = safelyAddTurbopackRule;

//# sourceMappingURL=constructTurbopackConfig.js.map