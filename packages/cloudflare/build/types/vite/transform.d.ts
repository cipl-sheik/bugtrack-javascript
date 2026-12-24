import { type BaseNode, type ProgramBody, type RewriteState } from '@bugtrack/bundler-plugins/rewriter';
import type MagicString from 'magic-string';
import { type SameWorkerBinding } from './wranglerConfig';
export type { BaseNode, ProgramBody };
/**
 * The kind of BugTrack wrapper to apply to an exported class.
 *
 * `durableObject` and `workflow` are keyed by name from the wrangler config
 * (`durable_objects.bindings`, `workflows`), since those class names are
 * authoritative there. `workerEntrypoint` is different: a worker's own
 * entrypoints aren't enumerated in its config, so they're detected structurally
 * (a class extending `WorkerEntrypoint` from `cloudflare:workers`), with the
 * config providing only a fallback for self-bound entrypoints whose base class
 * lives in another module.
 */
export type ClassWrapperKind = 'durableObject' | 'agent' | 'workflow' | 'workerEntrypoint';
export interface TransformContext {
    /**
     * Exported class name → the kind of BugTrack wrapper to apply. Populated from
     * the wrangler config, so the transform can wrap by name without resolving
     * each class's base type.
     */
    classWrappers: Map<string, ClassWrapperKind>;
    /**
     * Local class names detected as `agents` Agents. An Agent is configured as a Durable Object in
     * wrangler, so this upgrades those entries from `durableObject` to `agent`.
     */
    agentClasses?: ReadonlySet<string>;
    optionsFn: string;
    /** Import statement prepended when `optionsFn` references a separate module. */
    optionsImport?: string;
    /** Module the generated code imports `withBugTrack` and the class wrappers from. Defaults to `@bugtrack/cloudflare`. */
    bugtrackModule?: string;
    /** @see {@link import('./wranglerConfig').WorkerConfig.sameWorkerBindings} */
    sameWorkerBindings?: readonly SameWorkerBinding[];
    /**
     * Sources of the modules that the entry re-exports with `export * from` and that get their classes wrapped in
     * their own transform, after this one (the `worker.exports` file of a Void app). A same-worker binding to a
     * class that the entry does not have is then added at run time, when one of these modules exports an
     * instrumented class with that name.
     */
    separatelyWrappedModules?: readonly string[];
    /**
     * The Worker name and compatibility date, stored on `globalThis` as the default `serverName` and
     * the runtime version. The entry stores them also when nothing is wrapped, so hand-wrapped
     * handlers get them too.
     */
    workerInfo?: {
        name?: string;
        compatibilityDate?: string;
    };
    /**
     * Whether `export default <expression>` is wrapped with `withBugTrack`. False for the worker-entry
     * module of `@cloudflare/vite-plugin`, whose default export is the user entry's default export,
     * which the entry transform wraps.
     */
    wrapDefault?: boolean;
}
export interface TransformResult {
    code: string;
    map: ReturnType<MagicString['generateMap']>;
    /**
     * The configured class names that were actually wrapped. Lets the plugin warn
     * about configured classes it could not find, instead of silently leaving
     * them uninstrumented.
     */
    wrappedClasses: Set<string>;
}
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
export declare function applyAutoInstrumentTransforms(code: string, ast: ProgramBody, ctx: TransformContext, rewrite?: RewriteState): TransformResult | undefined;
//# sourceMappingURL=transform.d.ts.map