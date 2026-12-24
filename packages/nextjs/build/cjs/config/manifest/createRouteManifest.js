const require_runtime = require("../../_virtual/core/_rolldown/runtime.js");
let fs = require("fs");
let path = require("path");
const require_buildLogger = require("../buildLogger.js");
const require_util = require("../util.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/manifest/createRouteManifest.ts
/**
* Param names that are treated as an optional i18n prefix, so that unprefixed paths of the default
* locale (e.g. next-intl's `localePrefix: 'as-needed'`) still match their localized route pattern.
*/
const DEFAULT_LOCALE_PARAM_NAMES = [
	"locale",
	"lang",
	"language",
	"lng"
];
let manifestCache = null;
let lastAppDirPath = void 0;
let lastPagesDirPath = void 0;
let lastPageExtensions = void 0;
let lastIncludeRouteGroups = void 0;
let lastLocaleParamNames = void 0;
function isPageFile(filename) {
	return filename === "page.tsx" || filename === "page.jsx" || filename === "page.ts" || filename === "page.js";
}
function isRouteHandlerFile(filename) {
	return filename === "route.ts" || filename === "route.js" || filename === "route.tsx" || filename === "route.jsx";
}
function isRouteGroup(name) {
	return name.startsWith("(") && name.endsWith(")");
}
function normalizeRouteGroupPath(routePath) {
	return routePath.replace(/\/\((?=[^)/]*\))[^)/]+\)/g, "");
}
function getDynamicRouteSegment(name) {
	if (name.startsWith("[[...") && name.endsWith("]]")) return `:${name.slice(5, -2)}*?`;
	else if (name.startsWith("[...") && name.endsWith("]")) return `:${name.slice(4, -1)}*`;
	return `:${name.slice(1, -1)}`;
}
function buildRegexForDynamicRoute(routePath, localeParamNames) {
	const segments = routePath.split("/").filter(Boolean);
	const regexSegments = [];
	const paramNames = [];
	let hasOptionalCatchall = false;
	for (const segment of segments) if (segment.startsWith(":")) {
		const paramName = segment.substring(1);
		if (paramName.endsWith("*?")) {
			const cleanParamName = paramName.slice(0, -2);
			paramNames.push(cleanParamName);
			hasOptionalCatchall = true;
		} else if (paramName.endsWith("*")) {
			const cleanParamName = paramName.slice(0, -1);
			paramNames.push(cleanParamName);
			regexSegments.push("(.+)");
		} else {
			paramNames.push(paramName);
			regexSegments.push("([^/]+)");
		}
	} else regexSegments.push(segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	let pattern;
	if (hasOptionalCatchall) {
		if (regexSegments.length === 0) pattern = "^/(.*)$";
		else pattern = `^/${regexSegments.join("/")}(?:/(.*))?$`;
	} else pattern = `^/${regexSegments.join("/")}$`;
	return {
		regex: pattern,
		paramNames,
		hasOptionalPrefix: hasOptionalPrefix(paramNames, localeParamNames)
	};
}
/**
* Detect if the first parameter is an i18n prefix segment
*/
function hasOptionalPrefix(paramNames, localeParamNames) {
	const firstParam = paramNames[0];
	if (firstParam === void 0) return false;
	return localeParamNames.includes(firstParam);
}
function scanAppDirectory(dir, basePath = "", includeRouteGroups = false, localeParamNames = DEFAULT_LOCALE_PARAM_NAMES, silent) {
	const dynamicRoutes = [];
	const staticRoutes = [];
	try {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		const pageFile = entries.find((entry) => isPageFile(entry.name));
		const routeHandlerFile = !pageFile && entries.find((entry) => isRouteHandlerFile(entry.name));
		if (pageFile || routeHandlerFile) {
			const routePath = includeRouteGroups ? basePath || "/" : normalizeRouteGroupPath(basePath || "/");
			if (routePath.includes(":")) {
				const { regex, paramNames, hasOptionalPrefix } = buildRegexForDynamicRoute(routePath, localeParamNames);
				dynamicRoutes.push({
					path: routePath,
					regex,
					paramNames,
					hasOptionalPrefix,
					...routeHandlerFile ? { isRouteHandler: true } : {}
				});
			} else staticRoutes.push({
				path: routePath,
				...routeHandlerFile ? { isRouteHandler: true } : {}
			});
		}
		for (const entry of entries) if (entry.isDirectory()) {
			const fullPath = path.join(dir, entry.name);
			let routeSegment;
			const isDynamic = entry.name.startsWith("[") && entry.name.endsWith("]");
			if (isRouteGroup(entry.name)) {
				if (includeRouteGroups) routeSegment = entry.name;
				else routeSegment = "";
			} else if (isDynamic) routeSegment = getDynamicRouteSegment(entry.name);
			else routeSegment = entry.name;
			const subRoutes = scanAppDirectory(fullPath, routeSegment ? `${basePath}/${routeSegment}` : basePath, includeRouteGroups, localeParamNames, silent);
			dynamicRoutes.push(...subRoutes.dynamicRoutes);
			staticRoutes.push(...subRoutes.staticRoutes);
		}
	} catch (error) {
		require_buildLogger.getBuildLogger(silent).warn("[@bugtrack/nextjs] Error building route manifest:", error);
	}
	return {
		dynamicRoutes,
		staticRoutes
	};
}
const PAGES_ROUTER_SPECIAL_FILES = [
	"_app",
	"_document",
	"_error"
];
function isDirectory(dirPath) {
	return fs.existsSync(dirPath) && fs.lstatSync(dirPath).isDirectory();
}
function scanPagesDirectory(dir, basePath, pageExtensions, localeParamNames, silent, isRootDir = true) {
	const dynamicRoutes = [];
	const staticRoutes = [];
	try {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const isDynamic = entry.name.startsWith("[") && entry.name.endsWith("]");
			if (entry.isDirectory()) {
				const segment = isDynamic ? getDynamicRouteSegment(entry.name) : entry.name;
				const subRoutes = scanPagesDirectory(path.join(dir, entry.name), `${basePath}/${segment}`, pageExtensions, localeParamNames, silent, false);
				dynamicRoutes.push(...subRoutes.dynamicRoutes);
				staticRoutes.push(...subRoutes.staticRoutes);
				continue;
			}
			const extension = pageExtensions.find((ext) => entry.name.endsWith(`.${ext}`));
			if (!extension || entry.name.endsWith(".d.ts")) continue;
			const name = entry.name.slice(0, -(extension.length + 1));
			if (isRootDir && PAGES_ROUTER_SPECIAL_FILES.includes(name)) continue;
			const isDynamicFile = name.startsWith("[") && name.endsWith("]");
			const segment = name === "index" ? "" : isDynamicFile ? getDynamicRouteSegment(name) : name;
			const routePath = (segment ? `${basePath}/${segment}` : basePath) || "/";
			if (routePath.includes(":")) {
				const { regex, paramNames, hasOptionalPrefix } = buildRegexForDynamicRoute(routePath, localeParamNames);
				dynamicRoutes.push({
					path: routePath,
					regex,
					paramNames,
					hasOptionalPrefix,
					isPagesRoute: true
				});
			} else staticRoutes.push({
				path: routePath,
				isPagesRoute: true
			});
		}
	} catch (error) {
		require_buildLogger.getBuildLogger(silent).warn("[@bugtrack/nextjs] Error building route manifest:", error);
	}
	return {
		dynamicRoutes,
		staticRoutes
	};
}
function findRouterDirectories(options) {
	if (options.appDirPath || options.pagesDirPath) return {
		appDir: options.appDirPath,
		pagesDir: options.pagesDirPath
	};
	return {
		appDir: findRouterDirectory("app"),
		pagesDir: findRouterDirectory("pages")
	};
}
function findRouterDirectory(name) {
	const projectDir = process.cwd();
	return [path.join(projectDir, name), path.join(projectDir, "src", name)].find(isDirectory);
}
/**
* Returns a route manifest for the given App Router and Pages Router directories
*/
function createRouteManifest(options = {}) {
	const { appDir, pagesDir } = findRouterDirectories(options);
	if (!appDir && !pagesDir) return {
		dynamicRoutes: [],
		staticRoutes: []
	};
	const { basePath, includeRouteGroups, silent } = options;
	const localeParamNames = options.localeParamNames ?? DEFAULT_LOCALE_PARAM_NAMES;
	const pageExtensions = [...options.pageExtensions ?? require_util.DEFAULT_PAGE_EXTENSIONS].sort((a, b) => b.length - a.length);
	if (manifestCache && lastAppDirPath === appDir && lastPagesDirPath === pagesDir && lastPageExtensions?.join(",") === pageExtensions.join(",") && lastIncludeRouteGroups === includeRouteGroups && lastLocaleParamNames?.join(",") === localeParamNames.join(",")) return manifestCache;
	const emptyManifest = {
		dynamicRoutes: [],
		staticRoutes: []
	};
	const appRoutes = appDir ? scanAppDirectory(appDir, basePath, includeRouteGroups, localeParamNames, silent) : emptyManifest;
	const pagesRoutes = pagesDir ? scanPagesDirectory(pagesDir, basePath ?? "", pageExtensions, localeParamNames, silent) : emptyManifest;
	const manifest = {
		dynamicRoutes: [...appRoutes.dynamicRoutes, ...pagesRoutes.dynamicRoutes],
		staticRoutes: [...appRoutes.staticRoutes, ...pagesRoutes.staticRoutes]
	};
	manifestCache = manifest;
	lastAppDirPath = appDir;
	lastPagesDirPath = pagesDir;
	lastPageExtensions = pageExtensions;
	lastIncludeRouteGroups = includeRouteGroups;
	lastLocaleParamNames = localeParamNames;
	return manifest;
}
/**
* Returns the manifest with only the pages of the App Router. The client only names App Router navigations, which never
* land on a route handler or a Pages Router route, and the client bundle would publish the paths of the app's API.
*/
function getClientRouteManifest(manifest) {
	const isClientRoute = (route) => !route.isRouteHandler && !route.isPagesRoute;
	return {
		dynamicRoutes: manifest.dynamicRoutes.filter(isClientRoute),
		staticRoutes: manifest.staticRoutes.filter(isClientRoute)
	};
}
exports.DEFAULT_LOCALE_PARAM_NAMES = DEFAULT_LOCALE_PARAM_NAMES;
exports.createRouteManifest = createRouteManifest;
exports.getClientRouteManifest = getClientRouteManifest;

//# sourceMappingURL=createRouteManifest.js.map