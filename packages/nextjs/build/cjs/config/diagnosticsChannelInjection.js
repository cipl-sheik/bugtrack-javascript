let node_module = require("node:module");
// src/config/diagnosticsChannelInjection.ts
/**
* Instrumented packages verified (via e2e) to bundle correctly, removed from BugTrack's own
* `serverExternalPackages` defaults so the build-time loader can transform them. Everything else
* stays external and is instrumented by the runtime module hook instead. Deliberately an
* allowlist — bundling can break packages outright (e.g. `mysql` 2.x under Turbopack).
*/
const BUNDLE_SAFE_INSTRUMENTED_PACKAGES = ["ioredis"];
/**
* `@bugtrack/server-runtime-injection` (where `register.ts` and the bundled orchestrion runtime ship)
* must stay external: `register.ts` passes its own `__filename`/`import.meta.url` as the `parentURL`
* for `Module.register()` and resolves the ESM loader hook relative to that same location, so both
* only work while the code still lives at its real `node_modules` location. Bundled into an app
* server chunk instead, they would resolve from the chunk's output location, where neither the hook
* nor the vendored transformer it loads exists.
*
* `@bugtrack/server-utils` (the barrel + bundler plugins) is NOT here — it is meant to be bundled; the
* build-time snippet's `@bugtrack/server-utils` import is handled separately by the code-transform.
*/
const ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES = ["@bugtrack/server-runtime-injection"];
let nextjsRequire;
nextjsRequire = (0, node_module.createRequire)(__filename);
/** Whether `request` resolves as a `require`-able module (skips ESM-only subpaths like `/hook`). */
function isRequireResolvable(request) {
	try {
		nextjsRequire.resolve(request);
		return true;
	} catch {
		return false;
	}
}
/** Remove the given packages from a `serverExternalPackages` list. */
function filterInstrumentedExternals(externals, packagesToBundle) {
	const set = new Set(packagesToBundle);
	return externals.filter((name) => !set.has(name));
}
/**
* Where the generated forwarders live — one CJS one-liner per `@bugtrack/server-runtime-injection` entrypoint
* (see `scripts/buildRollup.ts`). Forwarding through `@bugtrack/nextjs`, always a direct dependency,
* is what makes the emitted specifier both resolvable from `.next/server/**` and relocation-safe.
*/
const ORCHESTRION_FORWARDER_PREFIX = "@bugtrack/nextjs/orchestrion-runtime/";
/** The forwarder specifier mirroring `request`: `<pkg>/a/b` → `…/orchestrion-runtime/a/b`. */
function getOrchestrionForwarderSpecifier(request, externalPackage) {
	const subpath = request.slice(externalPackage.length + 1);
	return `${ORCHESTRION_FORWARDER_PREFIX}${subpath || "index"}`;
}
/**
* A webpack `externals` array entry that keeps {@link ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES}
* external, via the matching forwarder under {@link ORCHESTRION_FORWARDER_PREFIX}.
*
* `serverExternalPackages` can't do this: Next only externalizes a package whose bare specifier
* also resolves from the project root (`resolveExternal`'s base-resolve check in
* `next/dist/build/handle-externals.js`), and under isolated installs this one doesn't — so Next
* silently bundles it, breaking the `Module.register` self-reference described on
* {@link ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES}.
*
* Must be placed *before* Next's own externals handler: webpack calls array entries in order and
* stops at the first result.
*/
async function externalizeOrchestrionRuntimePackages({ request }) {
	const externalPackage = request ? ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES.find((pkg) => request === pkg || request.startsWith(`${pkg}/`)) : void 0;
	if (!request || !externalPackage) return;
	if (!isRequireResolvable(request)) return;
	return `commonjs ${getOrchestrionForwarderSpecifier(request, externalPackage)}`;
}
exports.BUNDLE_SAFE_INSTRUMENTED_PACKAGES = BUNDLE_SAFE_INSTRUMENTED_PACKAGES;
exports.ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES = ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES;
exports.externalizeOrchestrionRuntimePackages = externalizeOrchestrionRuntimePackages;
exports.filterInstrumentedExternals = filterInstrumentedExternals;
exports.getOrchestrionForwarderSpecifier = getOrchestrionForwarderSpecifier;

//# sourceMappingURL=diagnosticsChannelInjection.js.map