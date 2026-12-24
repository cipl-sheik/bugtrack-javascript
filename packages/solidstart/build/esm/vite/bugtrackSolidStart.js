import { normalizeTunnelBasePath, resolveSourceMapsFeatures, stringifyForCodeInjection, warnOnRemovedBuildOptions } from "@bugtrack/core";
import { createBugTrackBuildPluginManager, getDisabledSourcemapsOptions } from "@bugtrack/bundler-plugins/core";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { bugtrackNitroVitePlugins } from "@bugtrack/server-utils/nitro/vite";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/vite";
import { getNitroRuntimeFilePath, getRuntimeRelease } from "./release.js";
import { makeAddBugTrackVitePluginSolidStart2, makeEnableSourceMapsVitePlugin } from "./sourceMaps.js";
// src/vite/bugtrackSolidStart.ts
/**
* Vite plugins for the BugTrack SolidStart SDK. Requires SolidStart 2.
*
* On SolidStart 1, use `withBugTrack` in `app.config.ts` instead.
*
* @example
* ```typescript
* // vite.config.ts
* import { bugtrackSolidStart } from '@bugtrack/solidstart/vite';
* import { solidStart } from '@solidjs/start/config';
* import { nitro } from 'nitro/vite';
* import { defineConfig } from 'vite';
*
* export default defineConfig({
*   plugins: [
*     solidStart(),
*     bugtrackSolidStart({
*       org: 'your-org',
*       project: 'your-project',
*     }),
*     nitro(),
*   ],
* });
* ```
*
* @param options - Options to configure the BugTrack Vite plugins
* @returns An array of Vite plugins
*/
function bugtrackSolidStart(options = {}) {
	warnOnRemovedBuildOptions(options, ["unstable_bugtrackVitePluginOptions"]);
	const runtimeRelease = getRuntimeRelease(options);
	const plugins = [
		makeBugTrackNitroPlugin(runtimeRelease),
		...bugtrackNitroVitePlugins(options, createBugTrackBuildPluginManager),
		makeServerEntryPlugin()
	];
	if (process.env.NODE_ENV === "development") return plugins;
	plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
	if (runtimeRelease) plugins.push(makeReleaseDefinePlugin(runtimeRelease));
	if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
		const sourceMapState = { sdkEnabledSourceMaps: false };
		plugins.push(...makeEnableSourceMapsVitePlugin(options, sourceMapState), ...makeAddBugTrackVitePluginSolidStart2(options, sourceMapState, runtimeRelease));
	} else plugins.push(...bugtrackVitePlugin(getDisabledSourcemapsOptions({ debug: options.debug })));
	return plugins;
}
const SERVER_RUNTIME_CONDITION = "bugtrack-solidstart-runtime";
/**
* Resolves `@bugtrack/solidstart` in server environments to the entry without the deprecated SolidStart 1
* `withBugTrack`. Its build-time imports (BugTrack CLI, oxc-parser) otherwise end up in the server output:
* Nitro traces their native files, and Rolldown still emits the CLI's dynamic-import chunks after
* tree-shaking the code that imports them.
*/
function makeServerEntryPlugin() {
	return {
		name: "bugtrack-solidstart-server-entry",
		configEnvironment(name, config) {
			if (name === "client" || config.consumer === "client" || !config.resolve?.conditions) return;
			return { resolve: { conditions: [SERVER_RUNTIME_CONDITION] } };
		}
	};
}
/**
* Defines the release for the release middleware, which runs on the server. The client environment stays without it:
* there, it would change the content hashes of the chunks on every release.
*/
function makeReleaseDefinePlugin(release) {
	return {
		name: "bugtrack-solidstart-release",
		configEnvironment(name, config) {
			if (name === "client" || config.consumer === "client") return;
			return { define: { __BUGTRACK_SOLIDSTART_RELEASE__: stringifyForCodeInjection(release) } };
		}
	};
}
/**
* Gives Nitro what only SolidStart knows: the base path the app is served under, for the managed tunnel, and the
* middleware that adds the release to the pages. `bugtrackNitroVitePlugins` sets up the rest of BugTrack on Nitro.
*
* `enforce: 'pre'` is load-bearing: Nitro creates its instance inside its own `config` hook, so a
* normal-priority hook sorting after it would be read too late and silently ignored.
*/
function makeBugTrackNitroPlugin(runtimeRelease) {
	return {
		name: "bugtrack-solidstart-nitro",
		enforce: "pre",
		config(userConfig) {
			const userNitro = userConfig.nitro;
			const userNitroBaseURL = userNitro?.runtimeConfig?.app?.baseURL || userNitro?.baseURL;
			const tunnelBasePath = normalizeTunnelBasePath(userNitroBaseURL || userConfig.server?.baseURL || userConfig.base);
			return {
				define: { __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(tunnelBasePath) },
				nitro: {
					...tunnelBasePath && !userNitroBaseURL && { runtimeConfig: { app: { baseURL: `${tunnelBasePath}/` } } },
					...runtimeRelease && { handlers: [{
						route: "/**",
						middleware: true,
						handler: getNitroRuntimeFilePath("releaseMiddleware.js")
					}] }
				}
			};
		}
	};
}
export { bugtrackSolidStart };

//# sourceMappingURL=bugtrackSolidStart.js.map