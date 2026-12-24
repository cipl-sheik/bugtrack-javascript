let node_fs = require("node:fs");
require("./moduleShape.js");
let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
// src/vite/agentClass.ts
/**
* Agent base classes, keyed by the module specifier they are imported from. A class extending any
* of these — directly or through a chain of local/imported subclasses — is an `agents` Agent rather
* than a plain Durable Object.
*
* `McpAgent`, `AIChatAgent` and `Think` all extend `Agent` themselves, but they live in packages
* whose sources we never walk into (see {@link followImport}), so each needs its own entry.
*/
const AGENT_BASE_CLASSES = {
	agents: /* @__PURE__ */ new Set(["Agent"]),
	"agents/mcp": /* @__PURE__ */ new Set(["McpAgent"]),
	"@cloudflare/ai-chat": /* @__PURE__ */ new Set(["AIChatAgent"]),
	"@cloudflare/think": /* @__PURE__ */ new Set(["Think"])
};
/**
* How many modules deep the base-class chain is followed. Guards against pathological module graphs;
* real Agent hierarchies are only a few levels deep.
*/
const MAX_DEPTH = 8;
/**
* Find which of `candidates` (top-level class names in the entry module) are Cloudflare
* [`agents`](https://www.npmjs.com/package/agents) Agents.
*
* An Agent is a Durable Object under the hood, so wrangler configures it as one and the transform
* would otherwise reach for `instrumentDurableObjectWithBugTrack`. Detecting the Agent base chain lets
* it pick `instrumentAgentWithBugTrack` instead, which adds the Agent-specific telemetry on top.
*
* Unlike `WorkerEntrypoint` detection, the chain is followed *across* modules: base classes commonly
* live in their own file (`import { MyBase } from './base'`), and there is no runtime fallback that
* would catch a missed one. Resolution stops at package boundaries — a base class imported from
* `node_modules` is only recognized when it is one of {@link AGENT_BASE_CLASSES}.
*/
async function detectAgentClasses(ast, entryId, candidates, resolver) {
	const ctx = {
		resolver,
		modules: /* @__PURE__ */ new Map([[entryId, (0, _bugtrack_bundler_plugins_rewriter.shapeFromAst)(ast)]])
	};
	const detected = /* @__PURE__ */ new Set();
	for (const name of candidates) if (await isAgentBinding(ctx, entryId, name, 0, /* @__PURE__ */ new Set())) detected.add(name);
	return detected;
}
/**
* The entry-module binding names a configured class name could refer to — a class declared under
* that name, an import of it from another module, a `export { X } from './x'` re-export, or the
* local binding an `export { Local as Configured }` specifier aliases.
*
* Keeps detection (which reads and scans other modules) off names no binding points at.
*/
function collectAgentCandidates(ast, configuredNames) {
	const shape = (0, _bugtrack_bundler_plugins_rewriter.shapeFromAst)(ast);
	const candidates = /* @__PURE__ */ new Set();
	const isResolvable = (name) => shape.classes.has(name) || shape.imports.has(name) || shape.reexports.has(name);
	for (const configured of configuredNames) {
		if (isResolvable(configured)) candidates.add(configured);
		const local = shape.localExports.get(configured);
		if (local && isResolvable(local)) candidates.add(local);
	}
	return candidates;
}
async function isAgentBinding(ctx, moduleId, name, depth, visited) {
	if (depth > MAX_DEPTH) return false;
	const key = `${moduleId} ${name}`;
	if (visited.has(key)) return false;
	visited.add(key);
	const shape = await getModuleShape(ctx, moduleId);
	if (!shape) return false;
	if (shape.classes.has(name)) return extendsAgent(ctx, shape, moduleId, shape.classes.get(name), depth, visited);
	const imported = shape.imports.get(name);
	if (imported) return followImport(ctx, moduleId, imported.source, imported.imported, depth, visited);
	if (name === _bugtrack_bundler_plugins_rewriter.DEFAULT_EXPORT) {
		if (shape.defaultExportIsClass) return extendsAgent(ctx, shape, moduleId, shape.defaultExportSuper, depth, visited);
		if (shape.defaultExportName) return isAgentBinding(ctx, moduleId, shape.defaultExportName, depth + 1, visited);
	}
	const localName = shape.localExports.get(name);
	if (localName) return isAgentBinding(ctx, moduleId, localName, depth + 1, visited);
	const reexport = shape.reexports.get(name);
	if (reexport) return followImport(ctx, moduleId, reexport.source, reexport.imported, depth, visited);
	for (const source of shape.starExports) if (await followImport(ctx, moduleId, source, name, depth, visited)) return true;
	return false;
}
/**
* Whether a superclass reference resolves to an Agent base — a bare identifier (imported, or a
* subclass declared in the same module) or `ns.Agent` off a namespace import.
*/
async function extendsAgent(ctx, shape, moduleId, superClass, depth, visited) {
	if (!superClass) return false;
	if (superClass.kind === "identifier") return isAgentBinding(ctx, moduleId, superClass.name, depth + 1, visited);
	const source = shape.namespaces.get(superClass.object);
	if (source) return followImport(ctx, moduleId, source, superClass.property, depth, visited);
	return false;
}
/** Resolve an import to its module and continue the search there, stopping at package boundaries. */
async function followImport(ctx, importerId, source, importedName, depth, visited) {
	if (AGENT_BASE_CLASSES[source]?.has(importedName)) return true;
	if (!ctx.resolver.resolve) return false;
	let resolved;
	try {
		resolved = await ctx.resolver.resolve(source, importerId);
	} catch {
		return false;
	}
	if (!resolved?.id) return false;
	if (resolved.id.includes("/node_modules/") || resolved.id.includes("\\node_modules\\")) return false;
	return isAgentBinding(ctx, resolved.id, importedName, depth + 1, visited);
}
async function getModuleShape(ctx, moduleId) {
	if (ctx.modules.has(moduleId)) return ctx.modules.get(moduleId);
	let shape;
	try {
		const code = ctx.resolver.readFile ? ctx.resolver.readFile(moduleId) : (0, node_fs.readFileSync)(moduleId.replace(/[?#].*$/, ""), "utf8");
		if (typeof code === "string") shape = (0, _bugtrack_bundler_plugins_rewriter.shapeFromSource)(code, moduleId);
	} catch {}
	ctx.modules.set(moduleId, shape);
	return shape;
}
exports.collectAgentCandidates = collectAgentCandidates;
exports.detectAgentClasses = detectAgentClasses;

//# sourceMappingURL=agentClass.js.map