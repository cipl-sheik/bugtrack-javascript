Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/_rolldown/runtime.js");
const require_sdk = require("./server/sdk.js");
const require_serverGlobals = require("./server/serverGlobals.js");
const require_wrapBugTrackHandleRequest = require("./server/wrapBugTrackHandleRequest.js");
const require_getMetaTagTransformer = require("./server/getMetaTagTransformer.js");
const require_createBugTrackHandleRequest = require("./server/createBugTrackHandleRequest.js");
const require_createBugTrackHandleError = require("./server/createBugTrackHandleError.js");
const require_tunnelRoute = require("./server/tunnelRoute.js");
const require_clientRelease = require("./server/clientRelease.js");
const require_createServerInstrumentation = require("./server/createServerInstrumentation.js");
require("./server/index.js");
exports._INTERNAL_injectClientRelease = require_clientRelease.injectClientRelease;
exports.createBugTrackHandleError = require_createBugTrackHandleError.createBugTrackHandleError;
exports.createBugTrackHandleRequest = require_createBugTrackHandleRequest.createBugTrackHandleRequest;
exports.createBugTrackServerInstrumentation = require_createServerInstrumentation.createBugTrackServerInstrumentation;
exports.getMetaTagTransformer = require_getMetaTagTransformer.getMetaTagTransformer;
exports.init = require_sdk.init;
exports.isInstrumentationApiUsed = require_serverGlobals.isInstrumentationApiUsed;
exports.setTunnelBasePath = require_tunnelRoute.setTunnelBasePath;
exports.wrapBugTrackHandleRequest = require_wrapBugTrackHandleRequest.wrapBugTrackHandleRequest;
var _bugtrack_node = require("@bugtrack/node");
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});
