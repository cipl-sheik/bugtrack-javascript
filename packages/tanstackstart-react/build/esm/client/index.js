import { init } from "./sdk.js";
export * from "@bugtrack/react";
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
export { bugtrackGlobalFunctionMiddleware, bugtrackGlobalRequestMiddleware, createBugTrackTunnelRoute, init, registerBugTrackServerTunnelRoute, setTunnelRoute, wrapMiddlewaresWithBugTrack };

//# sourceMappingURL=index.js.map