let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_core = require("@bugtrack/core");
// src/vite/makeCustomBugTrackVitePlugins.ts
/**
* Create a custom subset of bugtrack's vite plugins
*/
async function makeCustomBugTrackVitePlugins(options) {
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(options, ["unstable_bugtrackVitePluginOptions"]);
	(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(options.sourcemaps);
	const { debug, bundleSizeOptimizations, applicationKey, authToken, errorHandler, headers, moduleMetadata, org, project, bugtrackUrl, silent, telemetry, reactComponentAnnotation, release } = options;
	return (0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)({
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
			injectDebugIds: (0, _bugtrack_core.resolveSourceMapsFeatures)(options.sourcemaps).injectDebugIds,
			sdkDeleteSourceMaps: false,
			filesToDeleteAfterUpload: void 0
		}
	});
}
exports.makeCustomBugTrackVitePlugins = makeCustomBugTrackVitePlugins;

//# sourceMappingURL=makeCustomBugTrackVitePlugins.js.map