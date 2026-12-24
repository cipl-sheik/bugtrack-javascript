import { debug, escapeStringForRegex, resolveSourceMapsFeatures } from "@bugtrack/core";
import * as path from "path";
import { getBugTrackInstrumentations, getOrchestrionLoaderPath, resolveOrchestrionRuntimeRequest, serializeInstrumentations } from "@bugtrack/server-utils/orchestrion/webpack";
import { getBuildLogger } from "../buildLogger.js";
import { supportsNativeDebugIds, supportsTurbopackRuleCondition } from "../util.js";
import { isTracingExcludedAtBuildTime } from "../webpack.js";
import { getTunnelRouteInjectedValues } from "../withBugTrackConfig/tunnel.js";
import { generateValueInjectionRules } from "./generateValueInjectionRules.js";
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
	const shouldEnableNativeDebugIds = (supportsNativeDebugIds(nextJsVersion ?? "") && userNextConfig?.turbopack?.debugIds) ?? resolveSourceMapsFeatures(userBugTrackOptions?.sourcemaps).injectDebugIds;
	const newConfig = {
		...userNextConfig.turbopack,
		...shouldEnableNativeDebugIds ? { debugIds: true } : {}
	};
	const valueInjectionRules = generateValueInjectionRules({
		routeManifest,
		nextJsVersion,
		tunnelRouteValues: getTunnelRouteInjectedValues(userNextConfig, userBugTrackOptions),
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
	if (applicationKey && nextJsVersion && supportsTurbopackRuleCondition(nextJsVersion)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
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
		if (nextJsVersion && supportsTurbopackRuleCondition(nextJsVersion)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
			matcher: "*.{tsx,jsx}",
			rule: {
				condition: { not: "foreign" },
				loaders: [{
					loader: path.resolve(__dirname, "..", "loaders", "componentAnnotationLoader.js"),
					options: { ignoredComponents: reactComponentAnnotation.ignoredComponents ?? [] }
				}]
			}
		});
		else getBuildLogger(userBugTrackOptions?.silent).warn(`[@bugtrack/nextjs] \`reactComponentAnnotation\` is enabled but React component annotation requires Next.js 16+ on Turbopack builds${nextJsVersion ? ` (detected ${nextJsVersion})` : ""}. Your components will not be annotated.`);
	}
	if (isTracingExcludedAtBuildTime(userNextConfig, userBugTrackOptions)) newConfig.rules = safelyAddTurbopackRule(newConfig.rules, {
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
	if (userBugTrackOptions?.buildTimeInstrumentation === false || !nextJsVersion || !supportsTurbopackRuleCondition(nextJsVersion)) return rules;
	const importHelperPath = resolveOrchestrionRuntimeRequest("@bugtrack/server-utils");
	const filePatternsByPackage = /* @__PURE__ */ new Map();
	for (const { module } of getBugTrackInstrumentations()) {
		const patterns = filePatternsByPackage.get(module.name) ?? /* @__PURE__ */ new Set();
		filePatternsByPackage.set(module.name, patterns);
		if (typeof module.filePath === "string") patterns.add(escapeStringForRegex(module.filePath));
		else {
			const { source } = module.filePath;
			patterns.add(source.startsWith("^") ? source.slice(1) : ".*");
		}
	}
	return safelyAddTurbopackRule(rules, {
		matcher: "*.{js,mjs,cjs}",
		rule: {
			condition: { all: ["node", { path: new RegExp(`node_modules/(?:${Array.from(filePatternsByPackage, ([name, patterns]) => `${escapeStringForRegex(name)}/(?:${Array.from(patterns).join("|")})`).join("|")})$`) }] },
			loaders: [{
				loader: getOrchestrionLoaderPath(),
				options: {
					instrumentations: serializeInstrumentations(getBugTrackInstrumentations()),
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
		debug.log(`[@bugtrack/nextjs] - Turbopack rule already exists for ${matcher}. Please remove it from your Next.js config in order for BugTrack to work properly.`);
		return existingRules;
	}
	return {
		...existingRules,
		[matcher]: rule
	};
}
export { constructTurbopackConfig, safelyAddTurbopackRule };

//# sourceMappingURL=constructTurbopackConfig.js.map