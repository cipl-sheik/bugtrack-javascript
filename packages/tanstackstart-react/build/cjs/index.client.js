Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_index = require("./client/index.js");
const require_sdk = require("./client/sdk.js");
require("./common/index.js");
exports.bugtrackGlobalFunctionMiddleware = require_index.bugtrackGlobalFunctionMiddleware;
exports.bugtrackGlobalRequestMiddleware = require_index.bugtrackGlobalRequestMiddleware;
exports.createBugTrackTunnelRoute = require_index.createBugTrackTunnelRoute;
exports.init = require_sdk.init;
exports.registerBugTrackServerTunnelRoute = require_index.registerBugTrackServerTunnelRoute;
exports.setTunnelRoute = require_index.setTunnelRoute;
exports.wrapMiddlewaresWithBugTrack = require_index.wrapMiddlewaresWithBugTrack;
var _bugtrack_react = require("@bugtrack/react");
Object.prototype.hasOwnProperty.call(_bugtrack_react, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_react["__proto__"]
});
Object.keys(_bugtrack_react).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_react[k];
});
