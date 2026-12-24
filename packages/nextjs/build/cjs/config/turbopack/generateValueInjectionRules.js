const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let path = require("path");
const require_createRouteManifest = require("../manifest/createRouteManifest.js");
const require_util = require("../util.js");
path = require_runtime.__toESM(path);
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
		clientValues._bugtrackRouteManifest = JSON.stringify(require_createRouteManifest.getClientRouteManifest(routeManifest));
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
	const hasConditionSupport = nextJsVersion ? require_util.supportsTurbopackRuleCondition(nextJsVersion) : false;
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
exports.generateValueInjectionRules = generateValueInjectionRules;

//# sourceMappingURL=generateValueInjectionRules.js.map