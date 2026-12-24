import { debug } from "@bugtrack/core";
// src/runtime/utils/route-extraction.ts
const extractionResultCache = /* @__PURE__ */ new Map();
/**
* Extracts route information from the SSR context modules and URL.
*
* The function matches the requested URL against the build-time pages data. The build-time pages data
* contains the routes that were generated during the build process, which allows us to set the parametrized route.
*
* @param ssrContextModules - The modules from the SSR context.
* This is a Set of module paths that were used when loading one specific page.
* Example: `Set(['app.vue', 'components/Button.vue', 'pages/user/[userId].vue'])`
*
* @param requestedUrl - The requested URL string
* Example: `/user/123`
*
* @param buildTimePagesData
* An array of NuxtPage objects representing the build-time pages data.
* Example: [{ file: '/a/file/pages/some/path', path: '/some/path' }, { file: '/a/file/pages/user/[userId].vue', path: '/user/:userId()' }]
*/
function extractParametrizedRouteFromContext(ssrContextModules, requestedUrl, buildTimePagesData = []) {
	if (!ssrContextModules || !requestedUrl) return null;
	if (buildTimePagesData.length === 0) return null;
	const cacheKey = Array.from(ssrContextModules).sort().join("|");
	const cachedResult = extractionResultCache.get(cacheKey);
	if (cachedResult !== void 0) {
		debug.log("Found cached result for parametrized route:", requestedUrl);
		return cachedResult;
	}
	debug.log("No parametrized route found in cache lookup. Extracting parametrized route for:", requestedUrl);
	const modulePagePaths = Array.from(ssrContextModules).map((module) => {
		const filePathParts = module.split("/");
		if (filePathParts.length < 2) return null;
		return `/${filePathParts[0]}/${filePathParts.slice(1).join("/")}`;
	});
	for (const routeData of buildTimePagesData) if (routeData.file && routeData.path) {
		const normalizedFile = routeData.file.replace(/\\/g, "/");
		if (modulePagePaths.some((filePath) => filePath && normalizedFile.endsWith(filePath))) {
			const result = { parametrizedRoute: routeData.path };
			extractionResultCache.set(cacheKey, result);
			return result;
		}
	}
	extractionResultCache.set(cacheKey, null);
	return null;
}
export { extractParametrizedRouteFromContext };
