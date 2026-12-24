let node_path = require("node:path");
let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
let vite = require("vite");
const require_agentClass = require("./agentClass.js");
const require_instrumentFile = require("./instrumentFile.js");
const require_transform = require("./transform.js");
const require_cloudflareConfig = require("./cloudflareConfig.js");
const require_voidEntry = require("./voidEntry.js");
const require_wranglerConfig = require("./wranglerConfig.js");
// src/vite/autoInstrument.ts
function normalizePath(path) {
	return path.replace(/\\/g, "/");
}
const JS_EXTENSION_REGEX = /\.[cm]?[jt]sx?$/;
const NEXTJS_CLOUDFLARE_MODULE = "@bugtrack/nextjs/cloudflare";
const CLOUDFLARE_WORKER_ENTRY_ID = "virtual:cloudflare/worker-entry";
const VOID_WRANGLER_CONFIG = ".void-wrangler.jsonc";
/**
* Whether `@bugtrack/nextjs/cloudflare` resolves from `importer`. Vite throws instead of returning `null` when
* `@bugtrack/nextjs` is installed in a version without that entry.
*/
async function resolvesNextjsCloudflare(plugin, importer) {
	try {
		return !!await plugin?.resolve?.(NEXTJS_CLOUDFLARE_MODULE, importer);
	} catch {
		return false;
	}
}
function isCloudflareWorkerEntry(id) {
	return (id.charCodeAt(0) === 0 ? id.slice(1) : id).replace(/[?#].*$/, "") === CLOUDFLARE_WORKER_ENTRY_ID;
}
/**
* Exported names of the `export { A, B }` statements of a module, without `default`. With `reexportsOnly`,
* only the statements with a `from` clause count.
*/
function specifierExports(ast, reexportsOnly) {
	const names = [];
	for (const node of ast.body) {
		if (node.type !== "ExportNamedDeclaration") continue;
		const { source, specifiers } = node;
		if (reexportsOnly && typeof source?.value !== "string") continue;
		for (const specifier of specifiers ?? []) {
			const exported = specifier.exported?.name;
			if (exported && exported !== "default") names.push(exported);
		}
	}
	return names;
}
/**
* Whether the module re-exports everything from another module of its own file, as the shim
* `@bugtrack/tanstackstart-react` loads for the server entry does (`export * from "<entry>?bugtrack-tunnel-original"`).
* That module is transformed as the entry too, and its classes are wrapped there.
*/
function reexportsAllFromSameFile(ast, normalizedId) {
	return starReexportSources(ast).some((source) => normalizePath(source.replace(/[?#].*$/, "")) === normalizedId);
}
/** Sources of the `export * from "..."` statements of a module. */
function starReexportSources(ast) {
	const sources = [];
	for (const node of ast.body) {
		if (node.type !== "ExportAllDeclaration") continue;
		const { exported, source } = node;
		if (!exported && typeof source?.value === "string") sources.push(source.value);
	}
	return sources;
}
function configuredClassWrappers(config) {
	const classWrappers = /* @__PURE__ */ new Map();
	for (const { className } of config.durableObjects) classWrappers.set(className, "durableObject");
	for (const { className } of config.workflows) classWrappers.set(className, "workflow");
	for (const className of config.workerEntrypoints) classWrappers.set(className, "workerEntrypoint");
	return classWrappers;
}
function bugtrackCloudflareAutoInstrumentPlugin(options = {}) {
	let workerConfig;
	let entryFilePath;
	let entrySpecifier;
	let configPath;
	let resolveId;
	const resolvedEntries = /* @__PURE__ */ new Map();
	const virtualEntries = /* @__PURE__ */ new Map();
	let instrumentFilePath;
	let isVinext = false;
	let isVoid = false;
	const voidWorkerExports = /* @__PURE__ */ new Map();
	function resolveEntrySpecifier(plugin, specifier) {
		const environment = plugin?.environment;
		if (!environment || !resolveId) return Promise.resolve(void 0);
		let entry = resolvedEntries.get(environment.name);
		if (!entry) {
			entry = resolveId(environment, specifier, configPath).catch(() => void 0).then((id) => id ? normalizePath(id.replace(/[?#].*$/, "")) : void 0);
			resolvedEntries.set(environment.name, entry);
		}
		return entry;
	}
	async function instrumentFacadeEntrypoints({ ast, code, state, plugin }) {
		const names = specifierExports(ast, true);
		if (names.length === 0) return;
		const importer = entryFilePath ?? configPath;
		if (!importer) return;
		const bugtrackModule = isVinext && await resolvesNextjsCloudflare(plugin, importer) ? NEXTJS_CLOUDFLARE_MODULE : void 0;
		const { optionsFn, importStmt: optionsImport } = instrumentFilePath ? require_instrumentFile.buildOptionsImport(importer, instrumentFilePath, { absolute: true }) : {
			optionsFn: require_instrumentFile.ENV_FALLBACK_OPTIONS_FN,
			importStmt: void 0
		};
		const classWrappers = new Map(names.map((name) => [name, "workerEntrypoint"]));
		require_transform.applyAutoInstrumentTransforms(code, ast, {
			classWrappers,
			optionsFn,
			optionsImport,
			bugtrackModule,
			wrapDefault: false
		}, state);
	}
	function instrumentVoidWorkerExports(ctx, config, expected) {
		const { ast, code, id, state, plugin } = ctx;
		const classWrappers = configuredClassWrappers(config);
		for (const name of specifierExports(ast, false)) if (!classWrappers.has(name)) classWrappers.set(name, "workerEntrypoint");
		const { optionsFn, importStmt: optionsImport } = instrumentFilePath ? require_instrumentFile.buildOptionsImport(normalizePath(id.replace(/[?#].*$/, "")), instrumentFilePath) : {
			optionsFn: require_instrumentFile.ENV_FALLBACK_OPTIONS_FN,
			importStmt: void 0
		};
		const result = require_transform.applyAutoInstrumentTransforms(code, ast, {
			classWrappers,
			optionsFn,
			optionsImport,
			wrapDefault: false
		}, state);
		const missing = expected.filter((name) => !result?.wrappedClasses.has(name));
		if (missing.length > 0) plugin?.warn?.(`[bugtrack] Could not auto-instrument ${missing.join(", ")}. Neither the worker entry nor the \`worker.exports\` file has an export matching them. Export them by name or wrap them manually with corresponding \`instrument*WithBugTrack\` helpers.`);
	}
	async function instrumentEntry(ctx, config) {
		const { code, id, state } = ctx;
		const plugin = ctx.plugin;
		const virtualEntry = plugin?.environment && virtualEntries.get(plugin.environment.name);
		const entryPath = virtualEntry ?? (entrySpecifier ? await resolveEntrySpecifier(plugin, entrySpecifier) : entryFilePath);
		if (!entryPath) return;
		const normalizedId = normalizePath(id.replace(/[?#].*$/, ""));
		if (normalizedId !== entryPath) {
			if (!JS_EXTENSION_REGEX.test(normalizedId) || !JS_EXTENSION_REGEX.test(entryPath)) return;
			if (normalizedId.replace(JS_EXTENSION_REGEX, "") !== entryPath.replace(JS_EXTENSION_REGEX, "")) return;
		}
		const ast = ctx.ast;
		const classWrappers = configuredClassWrappers(config);
		if (isVoid) for (const className of require_voidEntry.voidWorkflowExports(ast)) classWrappers.set(className, "workflow");
		const agentCandidates = require_agentClass.collectAgentCandidates(ast, [...classWrappers].filter(([, kind]) => kind === "durableObject").map(([name]) => name));
		const agentClasses = agentCandidates.size > 0 ? await require_agentClass.detectAgentClasses(ast, normalizedId, agentCandidates, { resolve: plugin?.resolve?.bind(plugin) }) : void 0;
		const bugtrackModule = isVinext && await resolvesNextjsCloudflare(plugin, normalizedId) ? NEXTJS_CLOUDFLARE_MODULE : void 0;
		const { optionsFn, importStmt: optionsImport } = instrumentFilePath ? require_instrumentFile.buildOptionsImport(entryPath, instrumentFilePath, { absolute: !!virtualEntry }) : {
			optionsFn: require_instrumentFile.ENV_FALLBACK_OPTIONS_FN,
			importStmt: void 0
		};
		const reexportsEntry = reexportsAllFromSameFile(ast, normalizedId);
		const workerExports = isVoid ? starReexportSources(ast).filter((source) => (0, node_path.isAbsolute)(source)) : [];
		const wrappedClasses = require_transform.applyAutoInstrumentTransforms(code, ast, {
			classWrappers,
			agentClasses,
			optionsFn,
			optionsImport,
			sameWorkerBindings: config.sameWorkerBindings,
			separatelyWrappedModules: workerExports,
			bugtrackModule,
			workerInfo: {
				name: config.name,
				compatibilityDate: config.compatibilityDate
			},
			wrapDefault: !reexportsEntry
		}, state)?.wrappedClasses ?? /* @__PURE__ */ new Set();
		const missing = [...classWrappers.keys()].filter((name) => !wrappedClasses.has(name));
		for (const source of workerExports) voidWorkerExports.set(normalizePath(source), missing);
		if (missing.length > 0 && !reexportsEntry && workerExports.length === 0) plugin?.warn?.(`[bugtrack] Could not auto-instrument ${missing.join(", ")}. The worker entry has no export matching them. Star re-exports (\`export * from "./do"\`) are not matched. Export them by name or wrap them manually with corresponding \`instrument*WithBugTrack\` helpers.`);
	}
	return {
		...(0, _bugtrack_bundler_plugins_rewriter.createTransformPlugin)("vite", [{
			name: "cloudflare-worker-entry",
			include: { environment: (name) => name !== "client" },
			apply: async (ctx) => {
				if (!workerConfig || !entryFilePath && !entrySpecifier) return;
				if (isCloudflareWorkerEntry(ctx.id)) return instrumentFacadeEntrypoints(ctx);
				const expected = voidWorkerExports.get(normalizePath(ctx.id.replace(/[?#].*$/, "")));
				return expected ? instrumentVoidWorkerExports(ctx, workerConfig, expected) : instrumentEntry(ctx, workerConfig);
			}
		}]),
		name: "bugtrack-cloudflare-auto-instrument",
		enforce: "post",
		perEnvironmentStartEndDuringDev: true,
		async configResolved(config) {
			isVinext = config.plugins?.some((plugin) => plugin.name?.startsWith("vinext:")) ?? false;
			let result;
			if (!options.wranglerConfigPath) try {
				result = await require_cloudflareConfig.resolveCloudflareConfig(config.root, config.mode);
			} catch (error) {
				const reason = error instanceof Error ? error.message : String(error);
				config.logger?.warn(`[bugtrack] Could not load \`cloudflare.config.ts\`, auto-instrumentation disabled: ${reason}`);
				return;
			}
			result ?? (result = await require_wranglerConfig.resolveWranglerConfig(config.root, options.wranglerConfigPath));
			if (config.plugins?.some((plugin) => plugin.name === "void:routing")) {
				isVoid = true;
				result ?? (result = await require_wranglerConfig.resolveWranglerConfig(config.root, VOID_WRANGLER_CONFIG));
				workerConfig = result?.config ?? {
					durableObjects: [],
					workflows: [],
					workerEntrypoints: [],
					sameWorkerBindings: []
				};
				entryFilePath = normalizePath((0, node_path.resolve)(config.root, ".void/entry.ts"));
				instrumentFilePath = require_instrumentFile.resolveInstrumentFile(config.root);
				return;
			}
			result ?? (result = await require_wranglerConfig.resolveWranglerConfig(config.root, VOID_WRANGLER_CONFIG));
			if (!result) {
				config.logger?.warn(options.wranglerConfigPath ? `[bugtrack] Could not find or parse the wrangler config "${(0, node_path.basename)(options.wranglerConfigPath)}" (resolved against the Vite root) — auto-instrumentation disabled.` : "[bugtrack] Found no `cloudflare.config.ts` and no parseable wrangler config, auto-instrumentation disabled. Set `wranglerConfigPath` if your wrangler config uses a custom name.");
				return;
			}
			workerConfig = result.config;
			const main = workerConfig.main;
			if (main && (0, node_path.isAbsolute)(main)) {
				entryFilePath = normalizePath(main);
				instrumentFilePath = require_instrumentFile.resolveInstrumentFile((0, node_path.dirname)(main));
			} else if (main) {
				entrySpecifier = main;
				configPath = result.configPath;
				resolveId = (0, vite.createIdResolver)(config);
				instrumentFilePath = require_instrumentFile.resolveInstrumentFile(result.configDir);
			}
		},
		async buildStart() {
			const environment = this.environment;
			if (!entrySpecifier || !environment || environment.name === "client") return;
			if (await resolveEntrySpecifier(this, entrySpecifier)) return;
			const resolved = await this.resolve?.(entrySpecifier, configPath ?? "").catch(() => void 0);
			if (resolved) {
				virtualEntries.set(environment.name, normalizePath(resolved.id.replace(/[?#].*$/, "")));
				return;
			}
			this.warn?.(`[bugtrack] Could not resolve the Worker entry "${entrySpecifier}". Auto-instrumentation disabled.`);
		}
	};
}
exports.bugtrackCloudflareAutoInstrumentPlugin = bugtrackCloudflareAutoInstrumentPlugin;

//# sourceMappingURL=autoInstrument.js.map