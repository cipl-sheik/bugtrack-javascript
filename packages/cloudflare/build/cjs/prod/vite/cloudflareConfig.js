let node_fs = require("node:fs");
let node_path = require("node:path");
const require_wranglerConfig = require("./wranglerConfig.js");
// src/vite/cloudflareConfig.ts
const REMOVED_DURABLE_OBJECT_STATES = [
	"deleted",
	"renamed",
	"transferred"
];
const ENTRY_FILE_EXTENSIONS = [
	".mjs",
	".js",
	".mts",
	".ts",
	".jsx",
	".tsx"
];
/**
* Returns the absolute path of the entry file when `entrypoint` names one, otherwise `entrypoint`
* (a package export or virtual module) for Vite to resolve.
*/
function resolveEntryFile(root, entrypoint) {
	if (entrypoint && require_wranglerConfig.ENTRY_FILE_REGEX.test(entrypoint)) return (0, node_path.resolve)(root, entrypoint);
	if (!entrypoint || !(0, node_path.isAbsolute)(entrypoint)) return entrypoint;
	return [entrypoint, (0, node_path.join)(entrypoint, "index")].flatMap((path) => ENTRY_FILE_EXTENSIONS.map((extension) => `${path}${extension}`)).find(node_fs.existsSync) ?? entrypoint;
}
/**
* Reads `cloudflare.config.ts`, the config file of `@cloudflare/vite-plugin` v2, with the loader
* of `@cloudflare/config`, which the plugin uses too.
*
* Returns `undefined` when `root` has no such file, and throws when the loader or the file fails
* to load.
*/
async function resolveCloudflareConfig(root, mode) {
	const configPath = (0, node_path.resolve)(root, "cloudflare.config.ts");
	if (!(0, node_fs.existsSync)(configPath)) return;
	const { loadAndParseConfig } = await import("@cloudflare/config");
	const { config } = await loadAndParseConfig(configPath, {
		mode,
		isPreview: process.env.CLOUDFLARE_PREVIEW_BUILD === "true"
	});
	const { name, compatibilityDate, entrypoint, exports = {}, env = {} } = config.worker ?? {};
	const durableObjects = [];
	const workflows = [];
	const workerEntrypoints = /* @__PURE__ */ new Set();
	for (const [exportName, { type, state, name: workflowName }] of Object.entries(exports)) if (type === "durable-object" && !(state && REMOVED_DURABLE_OBJECT_STATES.includes(state))) durableObjects.push({
		name: exportName,
		className: exportName
	});
	else if (type === "workflow") workflows.push({
		name: workflowName ?? exportName,
		className: exportName
	});
	else if (type === "worker" && exportName !== "default") workerEntrypoints.add(exportName);
	const sameWorkerBindings = [];
	for (const [bindingName, { type, worker, exportName }] of Object.entries(env)) {
		if (!name || worker !== name) continue;
		if (type === "durable-object" && exportName) sameWorkerBindings.push({
			bindingName,
			className: exportName
		});
		else if (type === "worker") {
			sameWorkerBindings.push({
				bindingName,
				className: exportName ?? require_wranglerConfig.DEFAULT_EXPORT
			});
			if (exportName) workerEntrypoints.add(exportName);
		}
	}
	return {
		config: {
			name,
			compatibilityDate,
			main: resolveEntryFile(root, entrypoint),
			durableObjects,
			workflows,
			workerEntrypoints: [...workerEntrypoints],
			sameWorkerBindings
		},
		configPath,
		configDir: root
	};
}
exports.resolveCloudflareConfig = resolveCloudflareConfig;

//# sourceMappingURL=cloudflareConfig.js.map