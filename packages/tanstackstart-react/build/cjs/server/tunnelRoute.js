let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
// src/server/tunnelRoute.ts
const registeredTunnelRoutePaths = /* @__PURE__ */ new Set();
/**
* Drops the incoming `http.server` transaction for a tunnel route by matching its request path (the
* `url.path` attribute, set at span creation, so it works for static and streamed lifecycles).
* Called at server startup for the managed route and from the handler (self-registration) otherwise.
*/
function registerBugTrackServerTunnelRoute(path) {
	if (registeredTunnelRoutePaths.has(path)) return;
	const client = (0, _bugtrack_core.getClient)();
	if (!client) return;
	registeredTunnelRoutePaths.add(path);
	const options = client.getOptions();
	options.ignoreSpans = [...options.ignoreSpans ?? [], { attributes: { [_bugtrack_conventions_attributes.URL_PATH]: new RegExp(`^${(0, _bugtrack_core.escapeStringForRegex)(path)}(?:[/?#]|$)`) } }];
}
/**
* Creates a TanStack Start server route configuration for tunneling BugTrack envelopes.
*
* @example
* ```ts
* import { createFileRoute } from '@tanstack/react-router';
* import * as BugTrack from '@bugtrack/tanstackstart-react';
*
* export const Route = createFileRoute('/monitoring')({
*   server: BugTrack.createBugTrackTunnelRoute({
*     allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
*   }),
* });
* ```
*/
function createBugTrackTunnelRoute(options) {
	return { handlers: { POST: async ({ request }) => {
		registerBugTrackServerTunnelRoute(new URL(request.url).pathname);
		const allowedDsns = (options.allowedDsns?.length ? options.allowedDsns : void 0) ?? (() => {
			const dsn = (0, _bugtrack_core.getClient)()?.getDsn();
			return dsn ? [(0, _bugtrack_core.dsnToString)(dsn)] : void 0;
		})();
		if (!allowedDsns) return new Response("Tunnel route requires BugTrack server SDK initialized with a DSN, or pass allowedDsns explicitly.", { status: 500 });
		return (0, _bugtrack_core.handleTunnelRequest)(request, { allowedDsns });
	} } };
}
/**
* Enables the managed tunnel when the server entry loads, which the runtime then answers. The `bugtrackTanstackStart`
* Vite plugin calls this from the app's server entry, with its `tunnelRoute` and the base path Start routes on.
*
* `tunnelRoute` enables the managed tunnel on every server client the same way `serveTunnelIntegration` does, unless
* that integration is set up too, and the tunnel is then served from the client's config like in every other SDK.
*
* @internal Only the code the Vite plugin generates calls this, so its parameters can change at any time.
*/
function setTunnelRoute(tunnelRoute, basePath) {
	(0, _bugtrack_core_server.setTunnelDefaults)({
		tunnel: tunnelRoute,
		forward: _bugtrack_core_server.forwardTunnelRequest,
		basePath
	});
}
exports.createBugTrackTunnelRoute = createBugTrackTunnelRoute;
exports.registerBugTrackServerTunnelRoute = registerBugTrackServerTunnelRoute;
exports.setTunnelRoute = setTunnelRoute;

//# sourceMappingURL=tunnelRoute.js.map