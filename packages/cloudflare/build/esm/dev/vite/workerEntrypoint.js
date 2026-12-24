import { findClassesExtending } from "@bugtrack/bundler-plugins/rewriter";
// src/vite/workerEntrypoint.ts
/**
* Find top-level classes that (transitively, within this module) extend
* `WorkerEntrypoint` imported from `cloudflare:workers`.
*
* Only same-file base chains are resolvable here; a base class imported from
* another module is invisible and relies on the config self-binding fallback.
*/
function detectWorkerEntrypointClasses(ast) {
	return findClassesExtending(ast, {
		module: "cloudflare:workers",
		name: "WorkerEntrypoint"
	});
}
export { detectWorkerEntrypointClasses };

//# sourceMappingURL=workerEntrypoint.js.map