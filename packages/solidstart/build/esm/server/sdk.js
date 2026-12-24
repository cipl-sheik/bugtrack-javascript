import { URL_PATH } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, escapeStringForRegex } from "@bugtrack/core";
import { init as init$1 } from "@bugtrack/node";
import { getBasePath } from "../common/tunnel.js";
// src/server/sdk.ts
/**
* Initializes the server side of the Solid Start SDK
*/
function init(options) {
	const opts = {
		..._INTERNAL_captureOptionsSetByUser(options),
		ignoreSpans: [...options.ignoreSpans || [], getBuildAssetRequestFilter()]
	};
	applySdkMetadata(opts, "solidstart", ["solidstart", "node"]);
	return init$1(opts);
}
/**
* SolidStart serves its client build under `<base path>/_build/`. Matches `url.path`, because a span name has no path
* yet when `ignoreSpans` runs.
*/
function getBuildAssetRequestFilter() {
	const basePath = getBasePath();
	const pathPrefix = basePath.includes("://") ? "" : basePath;
	return {
		op: HTTP_SERVER,
		attributes: { [URL_PATH]: new RegExp(`^${escapeStringForRegex(pathPrefix)}/_build/`) }
	};
}
export { init };

//# sourceMappingURL=sdk.js.map