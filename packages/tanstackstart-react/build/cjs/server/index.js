Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
const require_sdk = require("./sdk.js");
const require_wrapFetchWithBugTrack = require("./wrapFetchWithBugTrack.js");
const require_middleware = require("./middleware.js");
const require_globalMiddleware = require("./globalMiddleware.js");
const require_releaseMetaTag = require("./releaseMetaTag.js");
const require_tunnelRoute = require("./tunnelRoute.js");
// src/server/index.ts
/**
* A no-op stub of the replay integration for the server. Router setup code is shared between client and server,
* so this stub is needed to prevent build errors during SSR bundling.
*/
const replayIntegration = (0, _bugtrack_core.defineIntegration)((_options) => {
	return {
		name: "Replay",
		setup() {}
	};
});
const _browserTracingIntegration = (0, _bugtrack_core.defineIntegration)((_options) => {
	return {
		name: "BrowserTracing",
		setup() {}
	};
});
/**
* A no-op stub of the browser tracing integration for the server. Router setup code is shared between client and server,
* so this stub is needed to prevent build errors during SSR bundling.
*/
function tanstackRouterBrowserTracingIntegration(_router, options) {
	return _browserTracingIntegration(options);
}
/**
* A passthrough error boundary for the server that doesn't depend on any react. Error boundaries don't catch SSR errors
* so they should simply be a passthrough.
*/
const ErrorBoundary = (props) => {
	if (!props.children) return null;
	if (typeof props.children === "function") return props.children();
	return props.children;
};
/**
* A passthrough error boundary wrapper for the server that doesn't depend on any react. Error boundaries don't catch
* SSR errors so they should simply be a passthrough.
*/
function withErrorBoundary(WrappedComponent) {
	return WrappedComponent;
}
exports.ErrorBoundary = ErrorBoundary;
exports._INTERNAL_addReleaseMetaTag = require_releaseMetaTag.addReleaseMetaTag;
exports.bugtrackGlobalFunctionMiddleware = require_globalMiddleware.bugtrackGlobalFunctionMiddleware;
exports.bugtrackGlobalRequestMiddleware = require_globalMiddleware.bugtrackGlobalRequestMiddleware;
exports.createBugTrackTunnelRoute = require_tunnelRoute.createBugTrackTunnelRoute;
exports.init = require_sdk.init;
exports.registerBugTrackServerTunnelRoute = require_tunnelRoute.registerBugTrackServerTunnelRoute;
exports.replayIntegration = replayIntegration;
exports.setTunnelRoute = require_tunnelRoute.setTunnelRoute;
exports.tanstackRouterBrowserTracingIntegration = tanstackRouterBrowserTracingIntegration;
exports.withErrorBoundary = withErrorBoundary;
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

//# sourceMappingURL=index.js.map