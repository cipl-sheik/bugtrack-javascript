import * as fs from "node:fs";
import * as path from "node:path";
import { stringifyForCodeInjection, uniq } from "@bugtrack/core";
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
				if (routeTreePath) patterns = extractRoutePatterns(fs.readFileSync(routeTreePath, "utf-8"));
			} catch {}
			return {
				code: code.replace(/__BUGTRACK_ROUTE_PATTERNS__/g, stringifyForCodeInjection(patterns)),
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
	const defaultPath = path.join(root, "src", ROUTE_TREE_FILE_NAME);
	if (fs.existsSync(defaultPath)) return defaultPath;
	for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
		if (!entry.isDirectory() || entry.name === "node_modules" || entry.name.startsWith(".")) continue;
		const candidate = path.join(root, entry.name, ROUTE_TREE_FILE_NAME);
		if (fs.existsSync(candidate)) return candidate;
	}
	const rootPath = path.join(root, ROUTE_TREE_FILE_NAME);
	return fs.existsSync(rootPath) ? rootPath : void 0;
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
	return uniq(patterns);
}
export { extractRoutePatterns, findRouteTreeFile, makeRoutePatternPlugin };

//# sourceMappingURL=routePatterns.js.map