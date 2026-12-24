const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_fs = require("node:fs");
let node_path = require("node:path");
let _bugtrack_core = require("@bugtrack/core");
node_fs = require_runtime.__toESM(node_fs);
node_path = require_runtime.__toESM(node_path);
// src/vite/routePatterns.ts
const ROUTE_TREE_FILE_NAME = "routeTree.gen.ts";
/**
* Extracts route patterns from TanStack Start's generated routeTree.gen.ts
* and replaces `__BUGTRACK_ROUTE_PATTERNS__` references with the extracted patterns.
*
* The route tree file is read during `transform` rather than `config` because
* TanStack Start generates it during the build.
*/
function makeRoutePatternPlugin() {
	let resolvedRoot = "";
	return {
		name: "bugtrack-tanstackstart-route-patterns",
		enforce: "post",
		configEnvironment(name, config, env) {
			if (env.command === "serve" || (config.consumer ?? (name === "client" ? "client" : "server")) !== "server") return null;
			return { resolve: { noExternal: ["@bugtrack/tanstackstart-react"] } };
		},
		configResolved(config) {
			resolvedRoot = config.root || process.cwd();
		},
		transform(code, _id) {
			if (!code.includes("__BUGTRACK_ROUTE_PATTERNS__")) return null;
			let patterns = [];
			try {
				const routeTreePath = findRouteTreeFile(resolvedRoot);
				if (routeTreePath) patterns = extractRoutePatterns(node_fs.readFileSync(routeTreePath, "utf-8"));
			} catch {}
			return {
				code: code.replace(/__BUGTRACK_ROUTE_PATTERNS__/g, (0, _bugtrack_core.stringifyForCodeInjection)(patterns)),
				map: null
			};
		}
	};
}
/**
* Finds the generated route tree. TanStack Start writes it to `<srcDirectory>/routeTree.gen.ts`, and the
* `srcDirectory` option (default `src`) is not exposed by its Vite plugin, so we check `src` first and then
* every other top-level directory.
*/
function findRouteTreeFile(root) {
	const defaultPath = node_path.join(root, "src", ROUTE_TREE_FILE_NAME);
	if (node_fs.existsSync(defaultPath)) return defaultPath;
	for (const entry of node_fs.readdirSync(root, { withFileTypes: true })) {
		if (!entry.isDirectory() || entry.name === "node_modules" || entry.name.startsWith(".")) continue;
		const candidate = node_path.join(root, entry.name, ROUTE_TREE_FILE_NAME);
		if (node_fs.existsSync(candidate)) return candidate;
	}
	const rootPath = node_path.join(root, ROUTE_TREE_FILE_NAME);
	return node_fs.existsSync(rootPath) ? rootPath : void 0;
}
/**
* Extracts full route path patterns from the content of routeTree.gen.ts.
*
* Parses the `fullPaths` type union which contains the resolved full paths
* (e.g., `fullPaths: '/' | '/page-a' | '/users/$userId'`).
* This is more reliable than `path:` properties which can be relative for nested routes.
*/
function extractRoutePatterns(content) {
	const fullPathsMatch = content.match(/fullPaths:\s*([\s\S]*?)(?:\n\s*\w|\n\})/);
	if (!fullPathsMatch) return [];
	const patterns = [];
	const pathRegex = /['"]([^'"]+)['"]/g;
	let match;
	while ((match = pathRegex.exec(fullPathsMatch[1] || "")) !== null) if (match[1]) patterns.push(match[1]);
	return (0, _bugtrack_core.uniq)(patterns);
}
exports.extractRoutePatterns = extractRoutePatterns;
exports.findRouteTreeFile = findRouteTreeFile;
exports.makeRoutePatternPlugin = makeRoutePatternPlugin;

//# sourceMappingURL=routePatterns.js.map