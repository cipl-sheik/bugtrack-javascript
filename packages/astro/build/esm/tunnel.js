import { GLOBAL_OBJ, applyBrowserTunnelDefaults } from "@bugtrack/core";
// src/tunnel.ts
/** Set by the BugTrack Astro integration from the `base` and `trailingSlash` config. */
const TUNNEL_OPTIONS_GLOBAL = "__bugtrack_astro_tunnel_options";
/**
* Serves the managed tunnel under the app's base path and with Astro's trailing slash policy, which Astro enforces
* before any middleware runs. Options the user set win.
*/
function applyAstroTunnelOptions(options) {
	const astroTunnelOptions = GLOBAL_OBJ[TUNNEL_OPTIONS_GLOBAL];
	options.tunnel = applyBrowserTunnelDefaults(options.tunnel, astroTunnelOptions);
}
export { TUNNEL_OPTIONS_GLOBAL, applyAstroTunnelOptions };

//# sourceMappingURL=tunnel.js.map