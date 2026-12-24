import { BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getClient } from "@bugtrack/core";
import { init as init$1 } from "@bugtrack/node";
import { isDeno } from "@bugtrack/server-utils";
import { DEBUG_BUILD } from "../debug-build.js";
// src/server/sdk.ts
/**
*
* @param options
*/
function init(options) {
	if (isEdgeRuntime()) return;
	const existingClient = getClient();
	if (existingClient) {
		DEBUG_BUILD && debug.log("SDK already initialized");
		return existingClient;
	}
	const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
	applySdkMetadata(opts, "astro", ["astro", "node"]);
	opts.ignoreSpans = [...opts.ignoreSpans || [], {
		op: HTTP_SERVER,
		attributes: { [BUGTRACK_ORIGIN]: "auto.http.http_server" }
	}];
	return init$1(opts);
}
function isEdgeRuntime() {
	return typeof EdgeRuntime === "string" || typeof Netlify !== "undefined" && isDeno();
}
export { init };

//# sourceMappingURL=sdk.js.map