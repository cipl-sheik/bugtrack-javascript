let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
const require_autoInstrumentMiddleware = require("./autoInstrumentMiddleware.js");
const require_nitroSourceMaps = require("./nitroSourceMaps.js");
const require_release = require("./release.js");
const require_routePatterns = require("./routePatterns.js");
const require_serverInstrumentation = require("./serverInstrumentation.js");
const require_sourceMaps = require("./sourceMaps.js");
const require_tunnelRoute = require("./tunnelRoute.js");
// src/vite/bugtrackTanstackStart.ts
let showedDeprecatedTunnelRouteWarning = false;
/**
* Vite plugins for the BugTrack TanStack Start SDK.
*
* @example
* ```typescript
* // vite.config.ts
* import { defineConfig } from 'vite';
* import { bugtrackTanstackStart } from '@bugtrack/tanstackstart-react/vite';
* import { tanstackStart } from '@tanstack/react-start/plugin/vite';
*
* export default defineConfig({
*   plugins: [
*     tanstackStart(),
*     bugtrackTanstackStart({
*       org: 'your-org',
*       project: 'your-project',
*     }),
*   ],
* });
* ```
*
* @param options - Options to configure the BugTrack Vite plugins
* @returns An array of Vite plugins
*/
function bugtrackTanstackStart(options = {}) {
	const { tunnelRoute } = options;
	if (tunnelRoute !== void 0 && !showedDeprecatedTunnelRouteWarning) {
		showedDeprecatedTunnelRouteWarning = true;
		console.warn("[@bugtrack/tanstackstart-react] The `tunnelRoute` option is deprecated. Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration()` to the server `BugTrack.init` instead.");
	}
	if (options.autoInstrument !== void 0 && options.autoInstrumentMiddleware !== void 0) (0, _bugtrack_bundler_plugins_core.warnOnIgnoredAutoInstrumentOption)("autoInstrumentMiddleware", "autoInstrument.middleware");
	const isDevelopment = process.env.NODE_ENV === "development";
	const release = isDevelopment ? void 0 : require_release.getRuntimeRelease(options);
	const tunnelBasePath = require_tunnelRoute.makeTunnelBasePathPlugin();
	const plugins = [
		require_routePatterns.makeRoutePatternPlugin(),
		tunnelBasePath.plugin,
		require_tunnelRoute.makeServerEntryTunnelPlugin(tunnelRoute, tunnelBasePath.getBasePath, release)
	];
	if (tunnelRoute) plugins.push(require_tunnelRoute.makeTunnelRoutePlugin(tunnelRoute, options.debug));
	const transformPlugin = require_autoInstrumentMiddleware.makeTransformPlugin(options);
	if (isDevelopment) return transformPlugin ? [...plugins, transformPlugin] : plugins;
	(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(options.sourcemaps);
	plugins.push(require_serverInstrumentation.makeServerInstrumentationPlugin({
		debug: options.debug,
		release
	}));
	plugins.push((0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
	const sourceMapState = require_sourceMaps.createSourceMapState();
	const { injectDebugIds, upload } = (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps);
	if (upload || options.sourcemaps?.delete === false && injectDebugIds) plugins.push(...require_sourceMaps.makeEnableSourceMapsVitePlugin(options, sourceMapState), require_nitroSourceMaps.makeEnableNitroSourceMapsPlugin(options, sourceMapState));
	const bundlerPluginOptions = release ? {
		...options,
		release: {
			...options.release,
			name: release,
			inject: false
		}
	} : options;
	plugins.push(...require_sourceMaps.makeAddBugTrackVitePlugin(bundlerPluginOptions, sourceMapState), require_nitroSourceMaps.makeComposeNitroServiceSourceMapsPlugin());
	if (transformPlugin) plugins.push(transformPlugin);
	return plugins;
}
exports.bugtrackTanstackStart = bugtrackTanstackStart;

//# sourceMappingURL=bugtrackTanstackStart.js.map