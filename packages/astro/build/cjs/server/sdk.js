let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_debug_build = require("../debug-build.js");
// src/server/sdk.ts
/**
*
* @param options
*/
function init(options) {
	if (isEdgeRuntime()) return;
	const existingClient = (0, _bugtrack_core.getClient)();
	if (existingClient) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("SDK already initialized");
		return existingClient;
	}
	const opts = { ...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options) };
	(0, _bugtrack_core.applySdkMetadata)(opts, "astro", ["astro", "node"]);
	opts.ignoreSpans = [...opts.ignoreSpans || [], {
		op: _bugtrack_conventions_op.HTTP_SERVER,
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.http_server" }
	}];
	return (0, _bugtrack_node.init)(opts);
}
function isEdgeRuntime() {
	return typeof EdgeRuntime === "string" || typeof Netlify !== "undefined" && (0, _bugtrack_server_utils.isDeno)();
}
exports.init = init;

//# sourceMappingURL=sdk.js.map