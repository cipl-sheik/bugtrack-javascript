let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
// src/vite/workerEntrypoint.ts
/**
* Find top-level classes that (transitively, within this module) extend
* `WorkerEntrypoint` imported from `cloudflare:workers`.
*
* Only same-file base chains are resolvable here; a base class imported from
* another module is invisible and relies on the config self-binding fallback.
*/
function detectWorkerEntrypointClasses(ast) {
	return (0, _bugtrack_bundler_plugins_rewriter.findClassesExtending)(ast, {
		module: "cloudflare:workers",
		name: "WorkerEntrypoint"
	});
}
exports.detectWorkerEntrypointClasses = detectWorkerEntrypointClasses;

//# sourceMappingURL=workerEntrypoint.js.map