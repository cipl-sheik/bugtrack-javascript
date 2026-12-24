import type { ProgramBody } from './transform';
/**
 * The subset of the Vite/Rollup plugin context needed to walk the module graph.
 *
 * `resolve` is optional: without it detection still works, but only for base-class chains declared
 * inside the entry module itself. `readFile` is injectable for tests and defaults to reading disk.
 *
 * Deliberately **no `load`**: awaiting the plugin context's `load()` from inside a `transform` hook
 * deadlocks the build — the module cannot finish loading while its own transform is still pending
 * (Rollup documents this hazard, and Vite's Rolldown pipeline is stricter still). Sibling modules
 * are therefore read straight off disk; see {@link getModuleShape}.
 */
export interface ModuleResolver {
    resolve?(source: string, importer: string): Promise<{
        id: string;
    } | null | undefined>;
    readFile?(id: string): string | undefined;
}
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
export declare function detectAgentClasses(ast: ProgramBody, entryId: string, candidates: Iterable<string>, resolver: ModuleResolver): Promise<Set<string>>;
/**
 * The entry-module binding names a configured class name could refer to — a class declared under
 * that name, an import of it from another module, a `export { X } from './x'` re-export, or the
 * local binding an `export { Local as Configured }` specifier aliases.
 *
 * Keeps detection (which reads and scans other modules) off names no binding points at.
 */
export declare function collectAgentCandidates(ast: ProgramBody, configuredNames: Iterable<string>): Set<string>;
//# sourceMappingURL=agentClass.d.ts.map