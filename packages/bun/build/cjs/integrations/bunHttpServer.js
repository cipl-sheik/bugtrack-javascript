const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_events = require("node:events");
let node_http = require("node:http");
let node_https = require("node:https");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
node_http = require_runtime.__toESM(node_http);
node_https = require_runtime.__toESM(node_https);
// src/integrations/bunHttpServer.ts
const INTEGRATION_NAME = "BunHttpServer";
let hasPatched = false;
/**
* Merges the incoming-request options of the client's `httpIntegration`
* under the given options. Bun does not publish
* `http.server.request.start`, so `httpIntegration` never applies them.
*/
function resolveOptions(options, client) {
	const httpOptions = client.getIntegrationByName("Http")?.serverRequestOptions ?? {};
	return {
		spans: options.spans ?? httpOptions.spans,
		sessions: options.sessions ?? httpOptions.sessions,
		sessionFlushingDelayMS: options.sessionFlushingDelayMS ?? httpOptions.sessionFlushingDelayMS,
		maxRequestBodySize: options.maxRequestBodySize ?? httpOptions.maxRequestBodySize,
		ignoreRequestBody: options.ignoreRequestBody ?? httpOptions.ignoreRequestBody,
		ignoreIncomingRequests: options.ignoreIncomingRequests ?? httpOptions.ignoreIncomingRequests,
		ignoreStaticAssets: options.ignoreStaticAssets ?? httpOptions.ignoreStaticAssets,
		onSpanCreated: options.onSpanCreated ?? httpOptions.onSpanCreated,
		onSpanEnd: options.onSpanEnd ?? httpOptions.onSpanEnd
	};
}
const _bunHttpServerIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		afterAllSetup(client) {
			instrumentBunHttpServer(resolveOptions(options, client));
		}
	};
});
/**
* Traces incoming requests to `node:http` servers running on Bun (for example Next.js with `bun --bun`) and keeps
* each request in its own trace. For `Bun.serve`, use {@link bunServerIntegration}.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.bunHttpServerIntegration(),
*   ],
* })
* ```
*/
const bunHttpServerIntegration = (0, _bugtrack_core.defineIntegration)(_bunHttpServerIntegration);
/**
* Patches `http.Server.prototype.emit` so each server's incoming requests are isolated using the
* same core instrumentation the Node SDK uses.
*
* Only exported for tests.
*/
function instrumentBunHttpServer(options = {}) {
	if (!(0, _bugtrack_server_utils.isBun)() || hasPatched) return;
	const { [_bugtrack_core_server.HTTP_ON_SERVER_REQUEST]: onServerRequest } = (0, _bugtrack_core_server.getHttpServerSubscriptions)({
		...options,
		errorMonitor: node_events.errorMonitor
	});
	const instrumented = /* @__PURE__ */ new WeakSet();
	const patchEmitOn = (ServerClass) => {
		const originalEmit = ServerClass.prototype.emit;
		ServerClass.prototype.emit = function(event, ...args) {
			if (event === "request" && !instrumented.has(this)) {
				instrumented.add(this);
				onServerRequest({ server: this }, _bugtrack_core_server.HTTP_ON_SERVER_REQUEST);
				return this.emit(event, ...args);
			}
			return originalEmit.call(this, event, ...args);
		};
	};
	patchEmitOn(node_http.Server);
	if (node_https.Server !== node_http.Server) patchEmitOn(node_https.Server);
	hasPatched = true;
}
exports.bunHttpServerIntegration = bunHttpServerIntegration;
exports.instrumentBunHttpServer = instrumentBunHttpServer;

//# sourceMappingURL=bunHttpServer.js.map