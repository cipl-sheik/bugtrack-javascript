let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_tunnelServer = require("../tunnelServer.js");
// src/integrations/serveTunnel.ts
/**
* Lets your server forward the events of a browser SDK set up with `tunnel: true` to BugTrack.
*
* With this integration on the server and `tunnel: true` in the browser `init`, the browser sends its events to your
* own server instead of BugTrack, where ad-blockers can't drop them, and your server forwards them to BugTrack.
*
* `Bun.serve` (including a default-exported server) and `node:http` servers answer the tunnel requests before the
* app sees them. A server started before `init` isn't covered. To serve them from your own code instead, set
* `intercept: false` and call `handleTunnelRequestIfMatched`.
*
* By default only envelopes for the server's own DSN are forwarded.
*
* @example
* ```js
* // Server
* BugTrack.init({
*   dsn: '__DSN__',
*   integrations: [BugTrack.serveTunnelIntegration()],
* });
*
* // Browser
* BugTrack.init({
*   dsn: '__DSN__',
*   tunnel: true,
* });
* ```
*/
const serveTunnelIntegration = (0, _bugtrack_server_utils.makeServeTunnelIntegration)(require_tunnelServer.instrumentBunServers);
exports.serveTunnelIntegration = serveTunnelIntegration;

//# sourceMappingURL=serveTunnel.js.map