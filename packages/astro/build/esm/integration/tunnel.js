import { TUNNEL_OPTIONS_GLOBAL } from "../tunnel.js";
import { WORKER_ENTRY_IDS } from "./cloudflare.js";
import { stringifyForCodeInjection } from "@bugtrack/core";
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
			return options?.ssr ? `import { setTunnelDefaults } from '@bugtrack/astro/middleware';\nsetTunnelDefaults(${stringifyForCodeInjection({ basePath: tunnelOptions.basePath })});` : `globalThis[${stringifyForCodeInjection(TUNNEL_OPTIONS_GLOBAL)}] = ${stringifyForCodeInjection(tunnelOptions)};`;
		},
		transform: (code, id) => WORKER_ENTRY_IDS.some((entryId) => id.includes(entryId)) ? TUNNEL_OPTIONS_IMPORT + code : null
	};
}
export { TUNNEL_OPTIONS_IMPORT, getAstroTunnelOptions, makeTunnelOptionsVitePlugin };

//# sourceMappingURL=tunnel.js.map