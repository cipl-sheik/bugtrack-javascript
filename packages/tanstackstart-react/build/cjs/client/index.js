Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/_rolldown/runtime.js");
const require_sdk = require("./sdk.js");
// src/client/index.ts
/**
* No-op stub for client-side builds.
* The actual implementation is server-only, but this stub is needed to prevent build errors.
*/
function wrapMiddlewaresWithBugTrack(middlewares) {
	return Object.values(middlewares);
}
/**
* No-op stub for client-side builds.
* The actual implementation is server-only, but this stub is needed to prevent rendering errors.
*/
const bugtrackGlobalRequestMiddleware = {
	"~types": void 0,
	_types: void 0,
	options: {}
};
/**
* No-op stub for client-side builds.
* The actual implementation is server-only, but this stub is needed to prevent rendering errors.
*/
const bugtrackGlobalFunctionMiddleware = {
	"~types": void 0,
	_types: void 0,
	options: {}
};
/**
* No-op stub for client-side builds.
* The actual implementation is server-only, but this stub is needed to prevent rendering errors.
*/
function createBugTrackTunnelRoute(_options) {
	return { handlers: { POST: async () => new Response(null, { status: 500 }) } };
}
/**
* No-op stub for client-side builds.
* The actual implementation is server-only, but this stub is needed so the managed tunnel route module
* can statically import it (the call is server-guarded and tree-shaken from the client bundle).
*/
function registerBugTrackServerTunnelRoute(_path) {}
/**
* No-op stub for client-side builds. The server entry that calls it only runs on the server.
*
* @internal
*/
function setTunnelRoute(_tunnelRoute, _basePath) {}
exports.bugtrackGlobalFunctionMiddleware = bugtrackGlobalFunctionMiddleware;
exports.bugtrackGlobalRequestMiddleware = bugtrackGlobalRequestMiddleware;
exports.createBugTrackTunnelRoute = createBugTrackTunnelRoute;
exports.init = require_sdk.init;
exports.registerBugTrackServerTunnelRoute = registerBugTrackServerTunnelRoute;
exports.setTunnelRoute = setTunnelRoute;
exports.wrapMiddlewaresWithBugTrack = wrapMiddlewaresWithBugTrack;
var _bugtrack_react = require("@bugtrack/react");
Object.prototype.hasOwnProperty.call(_bugtrack_react, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_react["__proto__"]
});
Object.keys(_bugtrack_react).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_react[k];
});

//# sourceMappingURL=index.js.map