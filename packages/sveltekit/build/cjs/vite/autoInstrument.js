let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
const require_kitConfig = require("./kitConfig.js");
// src/vite/autoInstrument.ts
const LOAD_WRAPPERS = ["wrapLoadWithBugTrack", "wrapServerLoadWithBugTrack"];
const UNIVERSAL_LOAD_FILE = /(?:^|[\\/])\+(page|layout)\.(js|ts|mjs|mts)$/;
const SERVER_LOAD_FILE = /(?:^|[\\/])\+(page|layout)\.server\.(js|ts|mjs|mts)$/;
/**
* Creates a Vite plugin that automatically instruments the parts of the app
* specified in @param options. This includes
*
* - universal `load` functions from `+page.(js|ts)` and `+layout.(js|ts)` files
* - server-only `load` functions from `+page.server.(js|ts)` and `+layout.server.(js|ts)` files
*
* @returns the plugin, or `undefined` when nothing is to be instrumented
*/
function makeAutoInstrumentationPlugin(options) {
	const { load: wrapLoadEnabled, serverLoad: wrapServerLoadEnabled, debug, getKitConfig } = options;
	let isServerBuild = void 0;
	const isServerEnvironment = (name) => name != null ? name === "ssr" : !!isServerBuild;
	let onlyInstrumentClientPromise;
	const shouldOnlyInstrumentClient = () => onlyInstrumentClientPromise ?? (onlyInstrumentClientPromise = getKitConfig().then(require_kitConfig.isNativeServerTracingEnabled));
	const plugin = (0, _bugtrack_bundler_plugins_rewriter.createTransformPlugin)("vite", [...wrapLoadEnabled ? [loadRule(UNIVERSAL_LOAD_FILE, "wrapLoadWithBugTrack", debug, async (environment) => {
		return !isServerEnvironment(environment) || !await shouldOnlyInstrumentClient();
	})] : [], ...wrapServerLoadEnabled ? [loadRule(SERVER_LOAD_FILE, "wrapServerLoadWithBugTrack", debug, async () => {
		return !await shouldOnlyInstrumentClient();
	})] : []]);
	return plugin && {
		...plugin,
		name: "bugtrack-auto-instrumentation",
		configResolved: (config) => {
			isServerBuild = !!config.build.ssr;
		}
	};
}
function loadRule(id, wrapper, debug, isEnabled) {
	return {
		name: wrapper,
		include: {
			id,
			contains: ["load"]
		},
		apply: async (ctx) => {
			if (!await isEnabled(ctx.plugin?.environment?.name)) return;
			if (wrapLoadExport(ctx, wrapper)) debug && console.log(`Wrapping ${ctx.id} with BugTrack load wrapper`);
		}
	};
}
/**
* Wraps the module's `load` export in place, in any export form, unless the
* user already wrapped it.
*
* @returns whether the export was wrapped
*/
function wrapLoadExport({ ast, state }, wrapper) {
	const handWrapped = (0, _bugtrack_bundler_plugins_rewriter.collectManuallyWrappedLocals)(ast, LOAD_WRAPPERS);
	const declaringStatements = (0, _bugtrack_bundler_plugins_rewriter.collectDeclaringStatements)(ast);
	const wrap = (target) => `typeof ${target} === 'function' ? ${wrapper}(${target}) : ${target}`;
	let wrapped = false;
	for (const node of (0, _bugtrack_bundler_plugins_rewriter.findNamedExports)(ast, "load")) {
		if (node.declaration) {
			if (handWrapped.has("load")) state.report.alreadyWrapped.push("load");
			else if ((0, _bugtrack_bundler_plugins_rewriter.wrapInlineExport)(state, node, "load", wrap)) wrapped = true;
			continue;
		}
		(0, _bugtrack_bundler_plugins_rewriter.wrapSpecifierExports)(state, node, (specifier, sourceLiteral, prelude) => {
			const local = specifier.local?.type === "Identifier" ? specifier.local.name : void 0;
			if ((0, _bugtrack_bundler_plugins_rewriter.exportedName)(specifier.exported) !== "load" || !local) return void 0;
			if (sourceLiteral) {
				wrapped = true;
				return (0, _bugtrack_bundler_plugins_rewriter.wrapForeignExport)(state, local, "load", sourceLiteral, prelude, wrap);
			}
			const declaringStatement = declaringStatements.get(local);
			if (handWrapped.has(local)) {
				state.report.alreadyWrapped.push("load");
				return;
			}
			if (!declaringStatement) return void 0;
			wrapped = true;
			return `${(0, _bugtrack_bundler_plugins_rewriter.wrapLocalBinding)(state, local, declaringStatement, wrap)} as load`;
		});
	}
	if (wrapped) {
		state.report.wrapped.push("load");
		if (!declaringStatements.has(wrapper)) (0, _bugtrack_bundler_plugins_rewriter.addImport)(state, ast, `import { ${wrapper} } from '@bugtrack/sveltekit';`);
	}
	return wrapped;
}
exports.makeAutoInstrumentationPlugin = makeAutoInstrumentationPlugin;

//# sourceMappingURL=autoInstrument.js.map