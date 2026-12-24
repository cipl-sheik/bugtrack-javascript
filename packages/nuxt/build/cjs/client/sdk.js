let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_buildAssets = require("../common/buildAssets.js");
const require_tunnel = require("../common/tunnel.js");
// src/client/sdk.ts
/**
* Initializes the client-side of the Nuxt SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const envFallback = {}.dev ? _bugtrack_core.DEV_ENVIRONMENT : _bugtrack_core.DEFAULT_ENVIRONMENT;
	const bugtrackOptions = {
		defaultIntegrations: [...(0, _bugtrack_browser.getDefaultIntegrations)(options)],
		environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT ?? envFallback,
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		ignoreSpans: [...options.ignoreSpans || [], ...getBuildManifestRequestFilters()]
	};
	require_tunnel.applyNuxtTunnelBasePath(bugtrackOptions);
	(0, _bugtrack_core.applySdkMetadata)(bugtrackOptions, "nuxt", ["nuxt", "vue"]);
	return (0, _bugtrack_browser.init)(bugtrackOptions);
}
/**
* Nuxt fetches its build manifest after hydration and polls for new builds. These requests would prolong pageloads.
* `url.full` holds the URL as the app passed it at span start, and the resolved URL later.
*/
function getBuildManifestRequestFilters() {
	const buildAssetsUrl = require_buildAssets.getNuxtPublicBuildAssetsUrl();
	if (!buildAssetsUrl) return [];
	const manifestUrl = `${buildAssetsUrl}builds/`;
	const urlPattern = [manifestUrl, resolveUrl(manifestUrl)].map(_bugtrack_core.escapeStringForRegex).join("|");
	return [{
		op: _bugtrack_conventions_op.HTTP_CLIENT,
		attributes: { [_bugtrack_conventions_attributes.URL_FULL]: new RegExp(`^(?:${urlPattern})`) }
	}];
}
function resolveUrl(url) {
	try {
		return new URL(url, _bugtrack_browser.WINDOW.location.href).href;
	} catch {
		return url;
	}
}
exports.init = init;

//# sourceMappingURL=sdk.js.map