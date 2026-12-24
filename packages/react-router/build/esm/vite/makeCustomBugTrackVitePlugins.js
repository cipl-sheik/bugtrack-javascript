import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from "@bugtrack/core";
// src/vite/makeCustomBugTrackVitePlugins.ts
/**
* Create a custom subset of bugtrack's vite plugins
*/
async function makeCustomBugTrackVitePlugins(options) {
	warnOnRemovedBuildOptions(options, ["unstable_bugtrackVitePluginOptions"]);
	warnOnConflictingSourceMapOptions(options.sourcemaps);
	const { debug, bundleSizeOptimizations, applicationKey, authToken, errorHandler, headers, moduleMetadata, org, project, bugtrackUrl, silent, telemetry, reactComponentAnnotation, release } = options;
	return bugtrackVitePlugin({
		applicationKey,
		authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
		bundleSizeOptimizations,
		debug: debug ?? false,
		errorHandler,
		headers,
		moduleMetadata,
		org: org ?? process.env.BUGTRACK_ORG,
		project: project ?? process.env.BUGTRACK_PROJECT,
		reactComponentAnnotation,
		release: {
			...release,
			inject: false
		},
		silent,
		telemetry: telemetry ?? true,
		url: bugtrackUrl,
		_metaOptions: { telemetry: { metaFramework: "react-router" } },
		sourcemaps: {
			upload: false,
			injectDebugIds: resolveSourceMapsFeatures(options.sourcemaps).injectDebugIds,
			sdkDeleteSourceMaps: false,
			filesToDeleteAfterUpload: void 0
		}
	});
}
export { makeCustomBugTrackVitePlugins };

//# sourceMappingURL=makeCustomBugTrackVitePlugins.js.map