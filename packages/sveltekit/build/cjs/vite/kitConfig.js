const require_runtime = require("../_virtual/_rolldown/runtime.js");
let path = require("path");
const require_svelteConfig = require("./svelteConfig.js");
path = require_runtime.__toESM(path);
// src/vite/kitConfig.ts
/** The plugin that carries the resolved SvelteKit config on its `api`, in SvelteKit 2 and 3 alike. */
const SVELTEKIT_SETUP_PLUGIN_NAME = "vite-plugin-sveltekit-setup";
/**
* Creates a Vite plugin that resolves the SvelteKit config once, plus a getter for other plugins
* to await it.
*
* The config comes from the `sveltekit()` Vite plugin's `api.options` rather than from
* `svelte.config.js`: SvelteKit 3 removed that file, and 2.66+ lets users move their config into
* `vite.config.js`. Loading `svelte.config.js` stays as the fallback, and isn't just an edge case:
* `api.options` only exists from 2.62 on, so every older 2.x app still resolves through the file,
* as do setups where the SvelteKit plugin isn't registered at all.
*
* Not `@sveltejs/load-config`: it re-resolves the `vite.config.js` we're being constructed by, so
* it ends up waiting on itself and hangs - and it reads this same `api.options` to begin with.
*/
function createKitConfigResolver() {
	let resolveConfig;
	const configPromise = new Promise((resolve) => {
		resolveConfig = resolve;
	});
	let isResolved = false;
	const settle = (config) => {
		if (!isResolved) {
			isResolved = true;
			resolveConfig(config);
		}
	};
	return {
		plugin: {
			name: "bugtrack-sveltekit-kit-config-resolver",
			enforce: "pre",
			config: (config) => {
				const kitConfig = findKitConfigInPlugins(config.plugins);
				if (kitConfig) settle(kitConfig);
				return null;
			},
			configResolved: async (config) => {
				if (isResolved) return;
				try {
					const kitConfig = findKitConfigInPlugins(config.plugins);
					settle(kitConfig ?? normalizeKitConfig(await require_svelteConfig.loadSvelteConfig()));
				} finally {
					settle({});
				}
			}
		},
		get: () => configPromise
	};
}
/**
* Picks the SvelteKit options off the SvelteKit Vite plugin, if it's registered.
* Exported only for testing.
*/
function findKitConfigInPlugins(plugins) {
	if (!Array.isArray(plugins)) return;
	for (const plugin of plugins.flat(1e400)) {
		if (!plugin || typeof plugin !== "object" || plugin.name !== SVELTEKIT_SETUP_PLUGIN_NAME) continue;
		const options = plugin.api?.options;
		if (options) return normalizeKitConfig(options);
	}
}
/**
* Flattens a SvelteKit 2 config (`{ kit: { ... } }`) to the SvelteKit 3 shape (`{ ... }`) and makes
* the paths we read relative and `/`-separated.
*
* SvelteKit resolves `outDir` and `files.hooks.*` against the cwd before exposing them on
* `api.options`, but everything downstream matches them as relative paths: the hooks file regexp
* against Vite module ids, the injected output dir against stack frames from another machine.
*
* Exported only for testing.
*/
function normalizeKitConfig(config) {
	const kitConfig = config?.kit ?? config ?? {};
	const hooks = kitConfig.files?.hooks;
	return {
		...kitConfig,
		...kitConfig.outDir !== void 0 && { outDir: toRelativePosixPath(kitConfig.outDir) },
		...hooks && { files: {
			...kitConfig.files,
			hooks: {
				...hooks,
				...hooks.client !== void 0 && { client: toRelativePosixPath(hooks.client) },
				...hooks.server !== void 0 && { server: toRelativePosixPath(hooks.server) }
			}
		} }
	};
}
function toRelativePosixPath(filePath) {
	return (path.isAbsolute(filePath) ? path.relative(process.cwd(), filePath) : filePath).split(path.sep).join("/");
}
/**
* Whether SvelteKit's native server-side tracing is enabled. If it is, we must not add our own
* server-side instrumentation on top of SvelteKit's, or we'd emit duplicate spans.
*/
function isNativeServerTracingEnabled(kitConfig) {
	return !!(kitConfig.tracing?.server || kitConfig.experimental?.tracing?.server);
}
exports.createKitConfigResolver = createKitConfigResolver;
exports.findKitConfigInPlugins = findKitConfigInPlugins;
exports.isNativeServerTracingEnabled = isNativeServerTracingEnabled;
exports.normalizeKitConfig = normalizeKitConfig;

//# sourceMappingURL=kitConfig.js.map