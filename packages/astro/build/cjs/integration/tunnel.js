const require_tunnel = require("../tunnel.js");
const require_cloudflare = require("./cloudflare.js");
let _bugtrack_core = require("@bugtrack/core");
// src/integration/tunnel.ts
const TUNNEL_OPTIONS_MODULE = "virtual:@bugtrack/astro/tunnel-options";
const RESOLVED_TUNNEL_OPTIONS_MODULE = `\0${TUNNEL_OPTIONS_MODULE}`;
/** The tunnel options Astro's routing requires, or `undefined` if the defaults work. */
function getAstroTunnelOptions(config) {
	const basePath = config.base?.replace(/\/$/, "");
	const trailingSlash = config.trailingSlash === "always";
	return basePath || trailingSlash ? {
		...basePath && { basePath },
		...trailingSlash && { trailingSlash }
	} : void 0;
}
/** Imported first in the injected init scripts, so the options are set before `BugTrack.init` runs. */
const TUNNEL_OPTIONS_IMPORT = `import "${TUNNEL_OPTIONS_MODULE}";\n`;
/**
* Serves the module that hands the tunnel options to the SDKs. On the server it goes through core's managed tunnel
* defaults, because the server client isn't always `@bugtrack/astro`'s: on Cloudflare Workers it's `@bugtrack/cloudflare`'s,
* created per request. The Worker entry imports the module first, so the defaults are set before any client exists.
*/
function makeTunnelOptionsVitePlugin(tunnelOptions) {
	return {
		name: "bugtrack-astro-tunnel-options",
		resolveId: (id) => id === TUNNEL_OPTIONS_MODULE ? RESOLVED_TUNNEL_OPTIONS_MODULE : null,
		load: (id, options) => {
			if (id !== RESOLVED_TUNNEL_OPTIONS_MODULE) return null;
			return options?.ssr ? `import { setTunnelDefaults } from '@bugtrack/astro/middleware';\nsetTunnelDefaults(${(0, _bugtrack_core.stringifyForCodeInjection)({ basePath: tunnelOptions.basePath })});` : `globalThis[${(0, _bugtrack_core.stringifyForCodeInjection)(require_tunnel.TUNNEL_OPTIONS_GLOBAL)}] = ${(0, _bugtrack_core.stringifyForCodeInjection)(tunnelOptions)};`;
		},
		transform: (code, id) => require_cloudflare.WORKER_ENTRY_IDS.some((entryId) => id.includes(entryId)) ? TUNNEL_OPTIONS_IMPORT + code : null
	};
}
exports.TUNNEL_OPTIONS_IMPORT = TUNNEL_OPTIONS_IMPORT;
exports.getAstroTunnelOptions = getAstroTunnelOptions;
exports.makeTunnelOptionsVitePlugin = makeTunnelOptionsVitePlugin;

//# sourceMappingURL=tunnel.js.map