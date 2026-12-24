let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_tunnel = require("../common/tunnel.js");
// src/server/sdk.ts
/**
* Initializes the server side of the Solid Start SDK
*/
function init(options) {
	const opts = {
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		ignoreSpans: [...options.ignoreSpans || [], getBuildAssetRequestFilter()]
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "solidstart", ["solidstart", "node"]);
	return (0, _bugtrack_node.init)(opts);
}
/**
* SolidStart serves its client build under `<base path>/_build/`. Matches `url.path`, because a span name has no path
* yet when `ignoreSpans` runs.
*/
function getBuildAssetRequestFilter() {
	const basePath = require_tunnel.getBasePath();
	const pathPrefix = basePath.includes("://") ? "" : basePath;
	return {
		op: _bugtrack_conventions_op.HTTP_SERVER,
		attributes: { [_bugtrack_conventions_attributes.URL_PATH]: new RegExp(`^${(0, _bugtrack_core.escapeStringForRegex)(pathPrefix)}/_build/`) }
	};
}
exports.init = init;

//# sourceMappingURL=sdk.js.map