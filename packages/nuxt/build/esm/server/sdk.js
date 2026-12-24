import { HTTP_REQUEST_METHOD, URL_PATH } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { DEFAULT_ENVIRONMENT, DEV_ENVIRONMENT, _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, debug, escapeStringForRegex, getClient, isClientClosed } from "@bugtrack/core";
import { init as init$1, nitroIntegration } from "@bugtrack/node";
import { vercelCronsIntegration } from "@bugtrack/server-utils";
import { getNuxtBuildAssetsPath, getNuxtPublicFilePaths } from "../common/buildAssets.js";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { isNuxtDevRuntime, isNuxtPrerenderRuntime, isNuxtServerInitialized, markNuxtServerInitialized } from "../common/devMode.js";
import { getBuildAssetRequestFilters } from "../runtime/utils/buildAssetRequestFilters.js";
import { withNuxtTracingChannelIntegration } from "../runtime/utils/nuxtTracingChannelIntegration.js";
// src/server/sdk.ts
/**
* Initializes the server-side of the Nuxt SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	if (isNuxtPrerenderRuntime()) {
		DEBUG_BUILD && debug.log("Detected a Nitro prerender build. Skipping BugTrack server initialization.");
		return;
	}
	const existingClient = getClient();
	if (isNuxtServerInitialized() && existingClient && !isClientClosed(existingClient)) {
		consoleSandbox(() => {
			console.log("[BugTrack] The BugTrack server SDK is already initialized, skipping a second initialization. The BugTrack server config is bundled into the Nitro server build, so a `node --import` preload of the config file is no longer needed and can be removed.");
		});
		return existingClient;
	}
	let isDevBuild = false;
	isDevBuild = !!import.meta.dev;
	const envFallback = isDevBuild || isNuxtDevRuntime() ? DEV_ENVIRONMENT : DEFAULT_ENVIRONMENT;
	const userOptions = _INTERNAL_captureOptionsSetByUser(options);
	const bugtrackOptions = {
		environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT ?? envFallback,
		...userOptions,
		integrations: withNuxtIntegrations(userOptions.integrations, options.defaultIntegrations === void 0),
		ignoreSpans: [
			...options.ignoreSpans || [],
			...getBuildAssetRequestFilters(getNuxtBuildAssetsPath()),
			...getPublicFileRequestFilters()
		]
	};
	applySdkMetadata(bugtrackOptions, "nuxt", ["nuxt", "node"]);
	const client = init$1(bugtrackOptions);
	if (client) markNuxtServerInitialized();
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
	const nuxtNitroIntegration = nitroIntegration({
		middleware: false,
		storage: false,
		serverTiming: false
	});
	const withTracingChannelIntegration = withNuxtTracingChannelIntegration(userIntegrations);
	return (defaultIntegrations) => withTracingChannelIntegration([...defaultIntegrations.map((integration) => integration.name === nuxtNitroIntegration.name ? {
		...integration,
		...nuxtNitroIntegration
	} : integration), ...hasSdkDefaultIntegrations ? [vercelCronsIntegration()] : []]);
}
/**
* Ignores files from `public/` that the HTTP integration's static asset filter misses, such as `.pdf` and `.txt` files.
* Matches exact paths, because a route can share a prefix with a public dir.
*/
function getPublicFileRequestFilters() {
	const paths = getNuxtPublicFilePaths();
	return paths.length ? [{
		op: HTTP_SERVER,
		attributes: {
			[HTTP_REQUEST_METHOD]: "GET",
			[URL_PATH]: new RegExp(`^(?:${paths.map(escapeStringForRegex).join("|")})$`)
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
			options.debug && DEBUG_BUILD && debug.log("NuxtClientSourceMapErrorFilter filtered error: ", errorMsg);
			return null;
		}
		return event;
	}), { id: "NuxtClientSourceMapErrorFilter" });
}
export { clientSourceMapErrorFilter, init };

//# sourceMappingURL=sdk.js.map