import { applySdkMetadata, stringifyForCodeInjection } from "@bugtrack/core";
import { builtinModules } from "module";
import { SERVER_INIT_IMPORT } from "./serverInit.js";
// src/integration/cloudflare.ts
const NODE_BUILTINS = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));
/**
* A Vite plugin that suppresses the "Automatically externalized node built-in module"
* warnings that Vite emits when bundling for Cloudflare Workers.
*
* These warnings are expected because `@bugtrack/astro` re-exports `@bugtrack/node` on the
* server side, and `@bugtrack/node` (plus OpenTelemetry) import many Node.js built-in
* modules. Vite correctly externalizes them, but warns about it. These warnings are
* harmless since Cloudflare Workers support Node.js built-ins under the `node:` prefix.
*/
function bugtrackCloudflareNodeWarningPlugin() {
	return {
		name: "bugtrack-astro-cloudflare-suppress-node-warnings",
		enforce: "pre",
		config() {
			return { ssr: { external: [...NODE_BUILTINS] } };
		}
	};
}
const WORKER_ENTRY_IDS = ["astrojs-ssr-virtual-entry", "virtual:cloudflare/worker-entry"];
/**
* A Vite plugin that wraps the Worker's default export handler with `@bugtrack/cloudflare`'s `withBugTrack` to provide:
* - `setAsyncLocalStorageAsyncContextStrategy()` for proper async context
* - Per-request isolation scopes via `wrapRequestHandler`
* - Trace context propagation
*
* With `importServerInit`, it also imports the server init at the top of the Worker entry. The wrap inits a client
* from the Wrangler bindings on each request, and the isolate keeps the first client it gets. So the user's
* `BugTrack.init()` has to run before that, or it gets back the bindings-only client and its options are ignored.
* This also runs the init for actions and API routes, which `injectScript('page-ssr')` doesn't reach.
*/
function bugtrackCloudflareVitePlugin({ importServerInit = false } = {}) {
	return {
		name: "bugtrack-astro-cloudflare",
		enforce: "post",
		transform(code, id) {
			if (!WORKER_ENTRY_IDS.some((entryId) => id.includes(entryId))) return;
			const defaultExportMatch = code.match(/export\s+default\s+([^;]+?)\s*;/);
			if (!defaultExportMatch) return;
			const originalExpr = defaultExportMatch[1];
			const sdkOptions = {};
			applySdkMetadata(sdkOptions, "astro", ["astro", "cloudflare"]);
			const wrappedExport = `export default withBugTrack(() => (${stringifyForCodeInjection(sdkOptions)}), ${originalExpr});`;
			return {
				code: [
					...importServerInit ? [SERVER_INIT_IMPORT.trim()] : [],
					"import { withBugTrack } from '@bugtrack/cloudflare';",
					code.replace(defaultExportMatch[0], wrappedExport)
				].join("\n"),
				map: null
			};
		}
	};
}
export { WORKER_ENTRY_IDS, bugtrackCloudflareNodeWarningPlugin, bugtrackCloudflareVitePlugin };

//# sourceMappingURL=cloudflare.js.map