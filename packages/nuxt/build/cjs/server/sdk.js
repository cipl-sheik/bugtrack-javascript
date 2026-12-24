let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_buildAssets = require("../common/buildAssets.js");
const require_debug_build = require("../common/debug-build.js");
const require_devMode = require("../common/devMode.js");
const require_buildAssetRequestFilters = require("../runtime/utils/buildAssetRequestFilters.js");
const require_nuxtTracingChannelIntegration = require("../runtime/utils/nuxtTracingChannelIntegration.js");
// src/server/sdk.ts
/**
* Initializes the server-side of the Nuxt SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	if (require_devMode.isNuxtPrerenderRuntime()) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Detected a Nitro prerender build. Skipping BugTrack server initialization.");
		return;
	}
	const existingClient = (0, _bugtrack_core.getClient)();
	if (require_devMode.isNuxtServerInitialized() && existingClient && !(0, _bugtrack_core.isClientClosed)(existingClient)) {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.log("[BugTrack] The BugTrack server SDK is already initialized, skipping a second initialization. The BugTrack server config is bundled into the Nitro server build, so a `node --import` preload of the config file is no longer needed and can be removed.");
		});
		return existingClient;
	}
	const envFallback = require_devMode.isNuxtDevRuntime() ? _bugtrack_core.DEV_ENVIRONMENT : _bugtrack_core.DEFAULT_ENVIRONMENT;
	const userOptions = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options);
	const bugtrackOptions = {
		environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT ?? envFallback,
		...userOptions,
		integrations: withNuxtIntegrations(userOptions.integrations, options.defaultIntegrations === void 0),
		ignoreSpans: [
			...options.ignoreSpans || [],
			...require_buildAssetRequestFilters.getBuildAssetRequestFilters(require_buildAssets.getNuxtBuildAssetsPath()),
			...getPublicFileRequestFilters()
		]
	};
	(0, _bugtrack_core.applySdkMetadata)(bugtrackOptions, "nuxt", ["nuxt", "node"]);
	const client = (0, _bugtrack_node.init)(bugtrackOptions);
	if (client) require_devMode.markNuxtServerInitialized();
	client?.addEventProcessor(clientSourceMapErrorFilter(options));
	return client;
}
/**
* Swaps the default Nitro integration for one without middleware spans, storage spans and `Server-Timing` headers.
* The Nuxt SDK already covers these, so with Nitro's tracing channels on, each operation would get two spans.
* Also adds `nuxtTracingChannelIntegration`, and `vercelCronsIntegration` unless `defaultIntegrations` is set.
*
* It wraps `integrations` and not `defaultIntegrations`, because only `initNode` resolves the defaults correctly
* (it also reads `BUGTRACK_TRACES_SAMPLE_RATE`).
*/
function withNuxtIntegrations(userIntegrations, hasSdkDefaultIntegrations) {
	const nuxtNitroIntegration = (0, _bugtrack_node.nitroIntegration)({
		middleware: false,
		storage: false,
		serverTiming: false
	});
	const withTracingChannelIntegration = require_nuxtTracingChannelIntegration.withNuxtTracingChannelIntegration(userIntegrations);
	return (defaultIntegrations) => withTracingChannelIntegration([...defaultIntegrations.map((integration) => integration.name === nuxtNitroIntegration.name ? {
		...integration,
		...nuxtNitroIntegration
	} : integration), ...hasSdkDefaultIntegrations ? [(0, _bugtrack_server_utils.vercelCronsIntegration)()] : []]);
}
/**
* Ignores files from `public/` that the HTTP integration's static asset filter misses, such as `.pdf` and `.txt` files.
* Matches exact paths, because a route can share a prefix with a public dir.
*/
function getPublicFileRequestFilters() {
	const paths = require_buildAssets.getNuxtPublicFilePaths();
	return paths.length ? [{
		op: _bugtrack_conventions_op.HTTP_SERVER,
		attributes: {
			[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: "GET",
			[_bugtrack_conventions_attributes.URL_PATH]: new RegExp(`^(?:${paths.map(_bugtrack_core.escapeStringForRegex).join("|")})$`)
		}
	}] : [];
}
/**
* The browser devtools try to get the source maps, but as client source maps may not be available there is going to be an error (no problem for the application though).
*
* Only exported for testing
*/
function clientSourceMapErrorFilter(options) {
	return Object.assign(((event) => {
		const errorMsg = event.exception?.values?.[0]?.value;
		if (errorMsg?.match(/^ENOENT: no such file or directory, open '.*\/_nuxt\/.*\.js\.map'/)) {
			options.debug && require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("NuxtClientSourceMapErrorFilter filtered error: ", errorMsg);
			return null;
		}
		return event;
	}), { id: "NuxtClientSourceMapErrorFilter" });
}
exports.clientSourceMapErrorFilter = clientSourceMapErrorFilter;
exports.init = init;

//# sourceMappingURL=sdk.js.map