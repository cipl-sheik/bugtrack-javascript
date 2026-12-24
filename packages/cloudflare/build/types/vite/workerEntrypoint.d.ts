import { type ProgramBody } from '@bugtrack/bundler-plugins/rewriter';
/**
 * Find top-level classes that (transitively, within this module) extend
 * `WorkerEntrypoint` imported from `cloudflare:workers`.
 *
 * Only same-file base chains are resolvable here; a base class imported from
 * another module is invisible and relies on the config self-binding fallback.
 */
export declare function detectWorkerEntrypointClasses(ast: ProgramBody): Set<string>;
//# sourceMappingURL=workerEntrypoint.d.ts.map