let node_fs = require("node:fs");
let node_path = require("node:path");
// src/vite/wranglerConfig.ts
const ENTRY_FILE_REGEX = /\.(?:m?[jt]s|[jt]sx)$/;
/** Stands in for a class name where a binding targets the module's default export. */
const DEFAULT_EXPORT = Symbol("defaultExport");
/**
* Locate and resolve the wrangler configuration via wrangler's own
* `unstable_readConfig` — the API `@cloudflare/vite-plugin` uses.
*
* We only locate the file (probing `wrangler.json`, `.jsonc`, `.toml` inside
* `root` with wrangler's own precedence, since it discovers from `cwd` rather
* than an arbitrary root); wrangler then parses it and flattens the active
* environment (honoring `CLOUDFLARE_ENV`). Durable Object and Workflow
* bindings are the active environment's, matching what the deployed Worker
* actually binds.
*
* Returns `undefined` when no config file is found or it can't be read/parsed
* (the caller warns and disables auto-instrumentation rather than failing the
* whole build).
*/
async function resolveWranglerConfig(root, explicitPath) {
	const configPath = explicitPath ? (0, node_path.resolve)(root, explicitPath) : [
		"wrangler.json",
		"wrangler.jsonc",
		"wrangler.toml"
	].map((name) => (0, node_path.resolve)(root, name)).find(node_fs.existsSync);
	if (!configPath || !(0, node_fs.existsSync)(configPath)) return;
	let raw;
	try {
		const { unstable_readConfig } = await import("wrangler");
		raw = unstable_readConfig({ config: configPath }, {
			hideWarnings: true,
			preserveOriginalMain: true
		});
	} catch {
		return;
	}
	const resolvedConfigPath = raw.configPath ?? configPath;
	const configDir = (0, node_path.dirname)(resolvedConfigPath);
	return {
		config: {
			name: raw.name,
			compatibilityDate: raw.compatibility_date,
			main: raw.main && ENTRY_FILE_REGEX.test(raw.main) ? (0, node_path.resolve)(configDir, raw.main) : raw.main,
			durableObjects: collectClassBindings(raw.durable_objects?.bindings),
			workflows: collectClassBindings(raw.workflows),
			workerEntrypoints: collectSelfBoundEntrypoints(raw),
			sameWorkerBindings: collectSameWorkerBindings(raw)
		},
		configPath: resolvedConfigPath,
		configDir
	};
}
/**
* Collect named `WorkerEntrypoint` exports the worker binds to itself. A service
* binding's `entrypoint` normally names an export on the *target* worker, so it
* is only ours when `service` equals this worker's own `name`. Without a `name`
* there is nothing to match against, so no entrypoints are derivable.
*/
function collectSelfBoundEntrypoints(raw) {
	if (!raw.name) return [];
	const entrypoints = /* @__PURE__ */ new Set();
	for (const binding of raw.services ?? []) if (binding?.service === raw.name && typeof binding.entrypoint === "string") entrypoints.add(binding.entrypoint);
	return [...entrypoints];
}
/**
* Bindings with a `script_name` or naming another worker target a class this build does not wrap,
* so they are excluded and stay opt-in.
*/
function collectSameWorkerBindings(raw) {
	const bindings = [];
	for (const binding of raw.durable_objects?.bindings ?? []) if (typeof binding?.name === "string" && typeof binding.class_name === "string" && !binding.script_name) bindings.push({
		bindingName: binding.name,
		className: binding.class_name
	});
	for (const binding of raw.services ?? []) if (raw.name && binding?.service === raw.name && typeof binding.binding === "string") bindings.push({
		bindingName: binding.binding,
		className: typeof binding.entrypoint === "string" ? binding.entrypoint : DEFAULT_EXPORT
	});
	return bindings;
}
/**
* Map wrangler class bindings (Durable Objects, Workflows — same shape) to the
* `{ name, className }` the transform needs, skipping duplicates and bindings
* with a `script_name` (those reference a class exported by a *different*
* worker, so there is nothing to wrap in this worker's entry file).
*/
function collectClassBindings(bindings) {
	const result = [];
	const seenClassNames = /* @__PURE__ */ new Set();
	for (const binding of bindings ?? []) {
		if (typeof binding?.class_name !== "string" || binding.script_name || seenClassNames.has(binding.class_name)) continue;
		seenClassNames.add(binding.class_name);
		result.push({
			name: binding.name,
			className: binding.class_name
		});
	}
	return result;
}
exports.DEFAULT_EXPORT = DEFAULT_EXPORT;
exports.ENTRY_FILE_REGEX = ENTRY_FILE_REGEX;
exports.resolveWranglerConfig = resolveWranglerConfig;

//# sourceMappingURL=wranglerConfig.js.map