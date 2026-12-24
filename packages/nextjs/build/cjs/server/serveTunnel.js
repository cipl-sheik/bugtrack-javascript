let _bugtrack_node = require("@bugtrack/node");
// src/server/serveTunnel.ts
/**
* Lets your server forward the events of a browser SDK set up with `tunnel: true` to BugTrack, so ad-blockers can't
* drop them.
*
* On Vercel, the tunnel requests are served by the generated Next.js route instead of being intercepted. By default
* only envelopes for the server's own DSN are forwarded.
*/
function serveTunnelIntegration(options = {}) {
	const isVercelDeployment = !!process.env.VERCEL && process.env.VERCEL_ENV !== "development";
	return (0, _bugtrack_node.serveTunnelIntegration)({
		...options,
		intercept: options.intercept ?? !isVercelDeployment
	});
}
exports.serveTunnelIntegration = serveTunnelIntegration;

//# sourceMappingURL=serveTunnel.js.map