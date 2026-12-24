import * as path from "path";
import { getClientRouteManifest } from "../manifest/createRouteManifest.js";
import { supportsTurbopackRuleCondition } from "../util.js";
// src/config/turbopack/generateValueInjectionRules.ts
/**
* Generate the value injection rules for client and server in turbopack config.
*/
function generateValueInjectionRules({ routeManifest, nextJsVersion, tunnelRouteValues, vercelCronsConfig, releaseName, distDirName, basePath, deterministicPrerenders }) {
	const rules = [];
	const isomorphicValues = { ...tunnelRouteValues };
	let clientValues = {};
	let serverValues = {};
	if (nextJsVersion) isomorphicValues._bugtrackNextJsVersion = nextJsVersion;
	if (basePath) isomorphicValues._bugtrackBasePath = basePath;
	if (routeManifest) {
		clientValues._bugtrackRouteManifest = JSON.stringify(getClientRouteManifest(routeManifest));
		serverValues._bugtrackRouteManifest = JSON.stringify(routeManifest);
	}
	if (vercelCronsConfig) serverValues._bugtrackVercelCronsConfig = JSON.stringify(vercelCronsConfig);
	serverValues._bugtrackTurbopack = true;
	if (releaseName) serverValues._bugtrackRelease = releaseName;
	if (distDirName) serverValues._bugtrackRewriteFramesDistDir = distDirName;
	if (deterministicPrerenders) serverValues._bugtrackDeterministicPrerenders = "true";
	if (Object.keys(isomorphicValues).length > 0) {
		clientValues = {
			...clientValues,
			...isomorphicValues
		};
		serverValues = {
			...serverValues,
			...isomorphicValues
		};
	}
	const hasConditionSupport = nextJsVersion ? supportsTurbopackRuleCondition(nextJsVersion) : false;
	if (Object.keys(clientValues).length > 0) rules.push({
		matcher: "**/instrumentation-client.*",
		rule: {
			...hasConditionSupport ? { condition: { not: "foreign" } } : {},
			loaders: [{
				loader: path.resolve(__dirname, "..", "loaders", "valueInjectionLoader.js"),
				options: { values: clientValues }
			}]
		}
	});
	if (Object.keys(serverValues).length > 0) rules.push({
		matcher: "**/instrumentation.*",
		rule: {
			...hasConditionSupport ? { condition: { not: "foreign" } } : {},
			loaders: [{
				loader: path.resolve(__dirname, "..", "loaders", "valueInjectionLoader.js"),
				options: { values: serverValues }
			}]
		}
	});
	return rules;
}
export { generateValueInjectionRules };

//# sourceMappingURL=generateValueInjectionRules.js.map