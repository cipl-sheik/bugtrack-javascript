import { defineIntegration } from "@bugtrack/core";
import { init } from "./sdk.js";
import { wrapFetchWithBugTrack } from "./wrapFetchWithBugTrack.js";
import { wrapMiddlewaresWithBugTrack } from "./middleware.js";
import { bugtrackGlobalFunctionMiddleware, bugtrackGlobalRequestMiddleware } from "./globalMiddleware.js";
import { addReleaseMetaTag } from "./releaseMetaTag.js";
import { createBugTrackTunnelRoute, registerBugTrackServerTunnelRoute, setTunnelRoute } from "./tunnelRoute.js";
export * from "@bugtrack/node";
// src/server/index.ts
/**
* A no-op stub of the replay integration for the server. Router setup code is shared between client and server,
* so this stub is needed to prevent build errors during SSR bundling.
*/
const replayIntegration = defineIntegration((_options) => {
	return {
		name: "Replay",
		setup() {}
	};
});
const _browserTracingIntegration = defineIntegration((_options) => {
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
export { ErrorBoundary, addReleaseMetaTag as _INTERNAL_addReleaseMetaTag, bugtrackGlobalFunctionMiddleware, bugtrackGlobalRequestMiddleware, createBugTrackTunnelRoute, init, registerBugTrackServerTunnelRoute, replayIntegration, setTunnelRoute, tanstackRouterBrowserTracingIntegration, withErrorBoundary, wrapFetchWithBugTrack, wrapMiddlewaresWithBugTrack };

//# sourceMappingURL=index.js.map