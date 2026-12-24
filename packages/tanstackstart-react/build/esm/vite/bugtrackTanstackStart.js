import { warnOnIgnoredAutoInstrumentOption } from "@bugtrack/bundler-plugins/core";
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions } from "@bugtrack/core";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/vite";
import { makeTransformPlugin } from "./autoInstrumentMiddleware.js";
import { makeComposeNitroServiceSourceMapsPlugin, makeEnableNitroSourceMapsPlugin } from "./nitroSourceMaps.js";
import { getRuntimeRelease } from "./release.js";
import { makeRoutePatternPlugin } from "./routePatterns.js";
import { makeServerInstrumentationPlugin } from "./serverInstrumentation.js";
import { createSourceMapState, makeAddBugTrackVitePlugin, makeEnableSourceMapsVitePlugin } from "./sourceMaps.js";
import { makeServerEntryTunnelPlugin, makeTunnelBasePathPlugin, makeTunnelRoutePlugin } from "./tunnelRoute.js";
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
	if (options.autoInstrument !== void 0 && options.autoInstrumentMiddleware !== void 0) warnOnIgnoredAutoInstrumentOption("autoInstrumentMiddleware", "autoInstrument.middleware");
	const isDevelopment = process.env.NODE_ENV === "development";
	const release = isDevelopment ? void 0 : getRuntimeRelease(options);
	const tunnelBasePath = makeTunnelBasePathPlugin();
	const plugins = [
		makeRoutePatternPlugin(),
		tunnelBasePath.plugin,
		makeServerEntryTunnelPlugin(tunnelRoute, tunnelBasePath.getBasePath, release)
	];
	if (tunnelRoute) plugins.push(makeTunnelRoutePlugin(tunnelRoute, options.debug));
	const transformPlugin = makeTransformPlugin(options);
	if (isDevelopment) return transformPlugin ? [...plugins, transformPlugin] : plugins;
	warnOnConflictingSourceMapOptions(options.sourcemaps);
	plugins.push(makeServerInstrumentationPlugin({
		debug: options.debug,
		release
	}));
	plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
	const sourceMapState = createSourceMapState();
	const { injectDebugIds, upload } = resolveSourceMapsFeatures(options.sourcemaps);
	if (upload || options.sourcemaps?.delete === false && injectDebugIds) plugins.push(...makeEnableSourceMapsVitePlugin(options, sourceMapState), makeEnableNitroSourceMapsPlugin(options, sourceMapState));
	const bundlerPluginOptions = release ? {
		...options,
		release: {
			...options.release,
			name: release,
			inject: false
		}
	} : options;
	plugins.push(...makeAddBugTrackVitePlugin(bundlerPluginOptions, sourceMapState), makeComposeNitroServiceSourceMapsPlugin());
	if (transformPlugin) plugins.push(transformPlugin);
	return plugins;
}
export { bugtrackTanstackStart };

//# sourceMappingURL=bugtrackTanstackStart.js.map