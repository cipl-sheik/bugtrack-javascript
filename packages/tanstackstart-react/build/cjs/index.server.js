Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_sdk = require("./server/sdk.js");
const require_wrapFetchWithBugTrack = require("./server/wrapFetchWithBugTrack.js");
const require_middleware = require("./server/middleware.js");
const require_globalMiddleware = require("./server/globalMiddleware.js");
const require_releaseMetaTag = require("./server/releaseMetaTag.js");
const require_tunnelRoute = require("./server/tunnelRoute.js");
const require_index = require("./server/index.js");
require("./common/index.js");
exports.ErrorBoundary = require_index.ErrorBoundary;
exports._INTERNAL_addReleaseMetaTag = require_releaseMetaTag.addReleaseMetaTag;
exports.bugtrackGlobalFunctionMiddleware = require_globalMiddleware.bugtrackGlobalFunctionMiddleware;
exports.bugtrackGlobalRequestMiddleware = require_globalMiddleware.bugtrackGlobalRequestMiddleware;
exports.createBugTrackTunnelRoute = require_tunnelRoute.createBugTrackTunnelRoute;
exports.init = require_sdk.init;
exports.registerBugTrackServerTunnelRoute = require_tunnelRoute.registerBugTrackServerTunnelRoute;
exports.replayIntegration = require_index.replayIntegration;
exports.setTunnelRoute = require_tunnelRoute.setTunnelRoute;
exports.tanstackRouterBrowserTracingIntegration = require_index.tanstackRouterBrowserTracingIntegration;
exports.withErrorBoundary = require_index.withErrorBoundary;
exports.wrapFetchWithBugTrack = require_wrapFetchWithBugTrack.wrapFetchWithBugTrack;
exports.wrapMiddlewaresWithBugTrack = require_middleware.wrapMiddlewaresWithBugTrack;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});
