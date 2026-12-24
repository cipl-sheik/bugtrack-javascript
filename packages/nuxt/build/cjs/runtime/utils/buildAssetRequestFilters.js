let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/runtime/utils/buildAssetRequestFilters.ts
/**
* Returns the `ignoreSpans` entries for requests to `buildAssetsPath` (`app.baseURL` + `app.buildAssetsDir`), the
* build output that the static asset filters miss, such as `.map` and `.json` files. Matches `url.path`, because a
* span name has no path yet when `ignoreSpans` runs. A runtime `NUXT_APP_BASE_URL` disables this filter, because the
* path comes from build-time config.
*/
function getBuildAssetRequestFilters(buildAssetsPath) {
	return buildAssetsPath ? [{
		op: _bugtrack_conventions_op.HTTP_SERVER,
		attributes: { [_bugtrack_conventions_attributes.URL_PATH]: new RegExp(`^${(0, _bugtrack_core.escapeStringForRegex)(buildAssetsPath)}`) }
	}] : [];
}
exports.getBuildAssetRequestFilters = getBuildAssetRequestFilters;

//# sourceMappingURL=buildAssetRequestFilters.js.map