import { WINDOW, getDefaultIntegrations, init as init$1 } from "@bugtrack/browser";
import { URL_FULL } from "@bugtrack/conventions/attributes";
import { HTTP_CLIENT } from "@bugtrack/conventions/op";
import { DEFAULT_ENVIRONMENT, DEV_ENVIRONMENT, _INTERNAL_captureOptionsSetByUser, applySdkMetadata, escapeStringForRegex } from "@bugtrack/core";
import { getNuxtPublicBuildAssetsUrl } from "../common/buildAssets.js";
import { applyNuxtTunnelBasePath } from "../common/tunnel.js";
// src/client/sdk.ts
/**
* Initializes the client-side of the Nuxt SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const envFallback = import.meta.dev ? DEV_ENVIRONMENT : DEFAULT_ENVIRONMENT;
	const bugtrackOptions = {
		defaultIntegrations: [...getDefaultIntegrations(options)],
		environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT ?? envFallback,
		..._INTERNAL_captureOptionsSetByUser(options),
		ignoreSpans: [...options.ignoreSpans || [], ...getBuildManifestRequestFilters()]
	};
	applyNuxtTunnelBasePath(bugtrackOptions);
	applySdkMetadata(bugtrackOptions, "nuxt", ["nuxt", "vue"]);
	return init$1(bugtrackOptions);
}
/**
* Nuxt fetches its build manifest after hydration and polls for new builds. These requests would prolong pageloads.
* `url.full` holds the URL as the app passed it at span start, and the resolved URL later.
*/
function getBuildManifestRequestFilters() {
	const buildAssetsUrl = getNuxtPublicBuildAssetsUrl();
	if (!buildAssetsUrl) return [];
	const manifestUrl = `${buildAssetsUrl}builds/`;
	const urlPattern = [manifestUrl, resolveUrl(manifestUrl)].map(escapeStringForRegex).join("|");
	return [{
		op: HTTP_CLIENT,
		attributes: { [URL_FULL]: new RegExp(`^(?:${urlPattern})`) }
	}];
}
function resolveUrl(url) {
	try {
		return new URL(url, WINDOW.location.href).href;
	} catch {
		return url;
	}
}
export { init };

//# sourceMappingURL=sdk.js.map