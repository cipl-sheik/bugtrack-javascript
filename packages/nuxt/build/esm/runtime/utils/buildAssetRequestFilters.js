import { URL_PATH } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { escapeStringForRegex } from "@bugtrack/core";
// src/runtime/utils/buildAssetRequestFilters.ts
/**
* Returns the `ignoreSpans` entries for requests to `buildAssetsPath` (`app.baseURL` + `app.buildAssetsDir`), the
* build output that the static asset filters miss, such as `.map` and `.json` files. Matches `url.path`, because a
* span name has no path yet when `ignoreSpans` runs. A runtime `NUXT_APP_BASE_URL` disables this filter, because the
* path comes from build-time config.
*/
function getBuildAssetRequestFilters(buildAssetsPath) {
	return buildAssetsPath ? [{
		op: HTTP_SERVER,
		attributes: { [URL_PATH]: new RegExp(`^${escapeStringForRegex(buildAssetsPath)}`) }
	}] : [];
}
export { getBuildAssetRequestFilters };

//# sourceMappingURL=buildAssetRequestFilters.js.map