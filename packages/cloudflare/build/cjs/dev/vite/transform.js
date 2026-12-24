let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
const require_wranglerConfig = require("./wranglerConfig.js");
const require_workerEntrypoint = require("./workerEntrypoint.js");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/transform.ts
const MERGED_OPTIONS_IDENTIFIER = "__BUGTRACK_OPTIONS__";
const WORKER_INFO_GLOBAL = "__BUGTRACK_CLOUDFLARE_WORKER__";
/** Specifier name a `export { default as X } from '...'` re-export uses for the source's default. */
const DEFAULT_IMPORT = "default";
/**
* The `@bugtrack/cloudflare` helper each wrapper kind emits. All share the same
* `(optionsCallback, Class)` signature. `WorkerEntrypoint` classes use
* `withBugTrack`, which runtime-detects the class type and routes accordingly.
*/
const WRAPPER_METHODS = {
	durableObject: "instrumentDurableObjectWithBugTrack",
	agent: "instrumentAgentWithBugTrack",
	workflow: "instrumentWorkflowWithBugTrack",
	workerEntrypoint: "withBugTrack"
};
/**
* Rewrite the worker entry source to wrap its default export with `withBugTrack`
* and any configured class export with its matching BugTrack wrapper (see
* {@link TransformContext.classWrappers}, e.g. Durable Object classes with
* `instrumentDurableObjectWithBugTrack`).
*
* Handles `export class MyDO {}`, `export const MyDO = <expression>`, the specifier form
* (`class MyDO {}` … `export { MyDO }` / `export { Foo as MyDO }`), and classes that live in
* another module (`import { MyDO } from './do'; export { MyDO }` or
* `export { MyDO } from './do'`). Only star re-exports (`export * from './do'`)
* are left alone — the plugin warns about those via
* {@link TransformResult.wrappedClasses}.
*
* Exported (rather than inlined into the plugin) so it can be unit-tested with a
* plain AST and no Vite context. Returns `undefined` when nothing was wrapped,
* there are no already-manually-wrapped classes to report, and there is no
* {@link TransformContext.workerInfo} to store.
*/
function applyAutoInstrumentTransforms(code, ast, ctx, rewrite = (0, _bugtrack_bundler_plugins_rewriter.createRewriteState)(code)) {
	const sameWorkerBindings = ctx.sameWorkerBindings ?? [];
	const state = {
		rewrite,
		wrappedClasses: /* @__PURE__ */ new Set(),
		topLevelClasses: (0, _bugtrack_bundler_plugins_rewriter.collectTopLevelClasses)(ast),
		classWrappers: ctx.classWrappers,
		agentClasses: ctx.agentClasses ?? /* @__PURE__ */ new Set(),
		workerEntrypointClasses: require_workerEntrypoint.detectWorkerEntrypointClasses(ast),
		optionsFn: sameWorkerBindings.length > 0 ? MERGED_OPTIONS_IDENTIFIER : ctx.optionsFn,
		autoWrapped: /* @__PURE__ */ new Set(),
		manuallyWrappedLocals: (0, _bugtrack_bundler_plugins_rewriter.collectManuallyWrappedLocals)(ast, Object.values(WRAPPER_METHODS)),
		declaringStatements: (0, _bugtrack_bundler_plugins_rewriter.collectDeclaringStatements)(ast)
	};
	const { wrappedClasses } = state;
	for (const node of ast.body) if (node.type === "ExportNamedDeclaration") handleNamedExport(node, ctx, state);
	if (ctx.wrapDefault !== false) {
		for (const node of ast.body) if (node.type === "ExportDefaultDeclaration") handleDefaultExport(node, state);
	}
	if (rewrite.needsImport) {
		if (sameWorkerBindings.length > 0) rewrite.prepend(buildMergedOptionsDeclaration(sameWorkerBindings, ctx.optionsFn, state, ctx.separatelyWrappedModules ?? []));
		if (ctx.optionsImport) rewrite.prepend(ctx.optionsImport);
		rewrite.prepend(`import * as __BUGTRACK__ from '${ctx.bugtrackModule ?? "@bugtrack/cloudflare"}';\n`);
	}
	if (ctx.workerInfo?.name || ctx.workerInfo?.compatibilityDate) rewrite.prepend(`globalThis.${WORKER_INFO_GLOBAL} = ${JSON.stringify(ctx.workerInfo)};\n`);
	else if (!rewrite.needsImport && wrappedClasses.size === 0) return;
	const ms = (0, _bugtrack_bundler_plugins_rewriter.applyEdits)(code, rewrite.edits);
	return {
		code: ms.toString(),
		map: ms.generateMap({ hires: true }),
		wrappedClasses
	};
}
/**
* Builds the callback that merges same-worker binding names into `rpcTracePropagationBindings` at
* runtime, the options object only exists once the callback runs with `env`. Only bindings whose
* class this transform wrapped survive, a hand-wrapped class runs on its own options.
*/
function buildMergedOptionsDeclaration(sameWorkerBindings, optionsFn, state, separatelyWrappedModules) {
	const names = sameWorkerBindings.filter(({ className }) => state.autoWrapped.has(className)).map(({ bindingName }) => (0, _bugtrack_core.stringifyForCodeInjection)(bindingName));
	const separatelyWrapped = separatelyWrappedModules.length ? sameWorkerBindings.filter(({ className }) => typeof className === "string" && !state.wrappedClasses.has(className)) : [];
	let imports = "";
	if (separatelyWrapped.length) {
		const namespaces = separatelyWrappedModules.map((source, index) => {
			const namespace = `__BUGTRACK_SEPARATELY_WRAPPED_${index}__`;
			imports += `import * as ${namespace} from ${(0, _bugtrack_core.stringifyForCodeInjection)(source)};\n`;
			return namespace;
		});
		const pairs = separatelyWrapped.map(({ bindingName, className }) => `[${(0, _bugtrack_core.stringifyForCodeInjection)(bindingName)}, ${(0, _bugtrack_core.stringifyForCodeInjection)(className)}]`);
		names.push(`...__BUGTRACK__._INTERNAL_instrumentedBindings([${pairs.join(", ")}], ${namespaces.join(", ")})`);
	}
	if (!names.length) return `const ${MERGED_OPTIONS_IDENTIFIER} = ${optionsFn};\n`;
	return `${imports}const ${MERGED_OPTIONS_IDENTIFIER} = (env) => { const opts = (${optionsFn})(env); return { ...opts, rpcTracePropagationBindings: [${names.join(", ")}, ...(opts?.rpcTracePropagationBindings ?? [])] }; };\n`;
}
/**
* Resolve the wrapper kind for a class export.
*
* Config (`classWrappers`) wins — it's authoritative for Durable Objects and
* Workflows, and provides the self-binding fallback for WorkerEntrypoints whose
* base class this module can't see. Otherwise a structurally-detected
* `WorkerEntrypoint` subclass (matched by its *local* name) gets wrapped with
* `withBugTrack`.
*
* `localName` is the binding **in this module** the export refers to, and must be
* left undefined for `export { X } from '...'`: there the specifier's name belongs
* to the source module, so matching it against anything detected here would wrap a
* class that merely shares a name.
*
* The one case where config is refined rather than obeyed is an `agents` Agent:
* it *is* a Durable Object, so wrangler can only ever describe it as one, and
* only the detected base chain distinguishes the two.
*/
function resolveWrapperKind(exportedName, localName, state) {
	const configured = state.classWrappers.get(exportedName);
	if (configured === "durableObject" && (localName && state.agentClasses.has(localName) || state.agentClasses.has(exportedName))) return "agent";
	if (configured) return configured;
	if (localName && state.workerEntrypointClasses.has(localName)) return "workerEntrypoint";
}
/** The `__BUGTRACK__.<helper>(options, target)` call for a wrapper kind. */
function wrapWith(kind, state) {
	return (target) => `__BUGTRACK__.${WRAPPER_METHODS[kind]}(${state.optionsFn}, ${target})`;
}
/**
* Like {@link wrapWith}, for a target from another module. The target may already be wrapped in its
* own module, which this transform cannot see, so the emitted guard returns such a target as-is
* instead of nesting a second wrapper around it.
*/
function guardedWrapWith(kind, state) {
	return (target) => `__BUGTRACK__._INTERNAL_wrapUnlessInstrumented(__BUGTRACK__.${WRAPPER_METHODS[kind]}, ${state.optionsFn}, ${target})`;
}
function handleDefaultExport(node, state) {
	if ((0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(node.declaration, "withBugTrack")) return;
	(0, _bugtrack_bundler_plugins_rewriter.wrapDefaultExport)(state.rewrite, node, wrapWith("workerEntrypoint", state));
	state.autoWrapped.add(require_wranglerConfig.DEFAULT_EXPORT);
}
function handleNamedExport(node, ctx, state) {
	const decl = node.declaration;
	if (decl?.type === "VariableDeclaration") {
		wrapVariableClassExports(node, decl, ctx, state);
		return;
	}
	if (decl?.type === "ClassDeclaration") {
		wrapInlineClassExport(node, decl, state);
		return;
	}
	(0, _bugtrack_bundler_plugins_rewriter.wrapSpecifierExports)(state.rewrite, node, (specifier, sourceLiteral, prelude) => wrapSpecifier(specifier, sourceLiteral, state, prelude));
}
/**
* `export const MyDO = instrumentDurableObjectWithBugTrack(...)` is counted as wrapped and left alone,
* so the plugin doesn't warn about it. Any other initializer is wrapped: the class behind it comes
* from an expression this transform cannot follow, as in the entry Void generates
* (`export const MyDO = definition.class`).
*/
function wrapVariableClassExports(exportNode, varDecl, ctx, state) {
	for (const declarator of varDecl.declarations ?? []) {
		const name = declarator.id?.type === "Identifier" ? declarator.id.name : void 0;
		const kind = name ? ctx.classWrappers.get(name) : void 0;
		if (!name || !kind || !declarator.init) continue;
		if (!(kind === "durableObject" ? [WRAPPER_METHODS.durableObject, WRAPPER_METHODS.agent] : [WRAPPER_METHODS[kind]]).some((method) => (0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(declarator.init, method))) {
			(0, _bugtrack_bundler_plugins_rewriter.wrapInlineExport)(state.rewrite, exportNode, name, guardedWrapWith(kind, state));
			state.autoWrapped.add(name);
		}
		state.wrappedClasses.add(name);
	}
}
/**
* The class declaration is never renamed (`class __BUGTRACK_ORIGINAL_MyAgent__`), because that would
* also rename what the class reports as `Function.prototype.name`, which libraries read to identify
* the user's class: `@cloudflare/think` hands `this.constructor.name` to the AI SDK as the telemetry
* `functionId`, and that surfaced as a `gen_ai.invoke_agent __BUGTRACK_ORIGINAL_MyAgent__` span.
* The wrapper gets its own binding instead, the same shape as the documented manual
* `instrument*WithBugTrack` pattern.
*/
function wrapInlineClassExport(exportNode, classDecl, state) {
	const classId = classDecl.id;
	const kind = classId ? resolveWrapperKind(classId.name, classId.name, state) : void 0;
	if (!classId || !kind) return;
	const className = classId.name;
	(0, _bugtrack_bundler_plugins_rewriter.wrapInlineExport)(state.rewrite, exportNode, className, wrapWith(kind, state));
	state.wrappedClasses.add(className);
	state.autoWrapped.add(className);
}
/**
* Handle one export specifier, returning the `Wrapped as Exported` pair to emit for a class that
* gets wrapped. The import/wrapper statements a cross-module pair depends on are pushed onto
* `prelude`; a local class's wrapper binding is emitted after its declaration instead.
*
* Returns `undefined` when the specifier can stay exactly as written: it doesn't name a configured
* class, or the binding is already hand-wrapped.
*/
function wrapSpecifier(specifier, sourceLiteral, state, prelude) {
	const exportedName = specifier.type === "ExportSpecifier" && specifier.exported?.type === "Identifier" ? specifier.exported.name : void 0;
	const localName = specifier.local?.type === "Identifier" ? specifier.local.name : void 0;
	const kind = exportedName ? resolveWrapperKind(exportedName, sourceLiteral ? void 0 : localName, state) : void 0;
	if (!exportedName || !localName) return void 0;
	if (!kind) {
		if (exportedName !== DEFAULT_IMPORT) return void 0;
		if (sourceLiteral) {
			const pair = (0, _bugtrack_bundler_plugins_rewriter.wrapDefaultReexport)(state.rewrite, localName, sourceLiteral, prelude, guardedWrapWith("workerEntrypoint", state));
			state.autoWrapped.add(require_wranglerConfig.DEFAULT_EXPORT);
			return pair;
		}
		if (state.manuallyWrappedLocals.has(localName)) return void 0;
		const pair = (0, _bugtrack_bundler_plugins_rewriter.wrapDefaultSpecifier)(state.rewrite, localName, state.declaringStatements.get(localName), wrapWith("workerEntrypoint", state));
		state.autoWrapped.add(require_wranglerConfig.DEFAULT_EXPORT);
		return pair;
	}
	if (!sourceLiteral) {
		const localClass = state.topLevelClasses.get(localName);
		if (localClass?.id) {
			const wrappedName = (0, _bugtrack_bundler_plugins_rewriter.wrapLocalBinding)(state.rewrite, localName, localClass, wrapWith(kind, state));
			state.wrappedClasses.add(exportedName);
			return `${wrappedName} as ${exportedName}`;
		}
		if (state.manuallyWrappedLocals.has(localName)) {
			state.wrappedClasses.add(exportedName);
			return;
		}
	}
	const pair = (0, _bugtrack_bundler_plugins_rewriter.wrapForeignExport)(state.rewrite, localName, exportedName, sourceLiteral, prelude, guardedWrapWith(kind, state));
	state.wrappedClasses.add(exportedName);
	state.autoWrapped.add(exportedName);
	return pair;
}
exports.applyAutoInstrumentTransforms = applyAutoInstrumentTransforms;

//# sourceMappingURL=transform.js.map