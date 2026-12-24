import { errorMonitor } from "node:events";
import * as http from "node:http";
import * as https from "node:https";
import { defineIntegration } from "@bugtrack/core";
import { HTTP_ON_SERVER_REQUEST, getHttpServerSubscriptions } from "@bugtrack/core/server";
import { isBun } from "@bugtrack/server-utils";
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
const bunHttpServerIntegration = defineIntegration(_bunHttpServerIntegration);
/**
* Patches `http.Server.prototype.emit` so each server's incoming requests are isolated using the
* same core instrumentation the Node SDK uses.
*
* Only exported for tests.
*/
function instrumentBunHttpServer(options = {}) {
	if (!isBun() || hasPatched) return;
	const { [HTTP_ON_SERVER_REQUEST]: onServerRequest } = getHttpServerSubscriptions({
		...options,
		errorMonitor
	});
	const instrumented = /* @__PURE__ */ new WeakSet();
	const patchEmitOn = (ServerClass) => {
		const originalEmit = ServerClass.prototype.emit;
		ServerClass.prototype.emit = function(event, ...args) {
			if (event === "request" && !instrumented.has(this)) {
				instrumented.add(this);
				onServerRequest({ server: this }, HTTP_ON_SERVER_REQUEST);
				return this.emit(event, ...args);
			}
			return originalEmit.call(this, event, ...args);
		};
	};
	patchEmitOn(http.Server);
	if (https.Server !== http.Server) patchEmitOn(https.Server);
	hasPatched = true;
}
export { bunHttpServerIntegration, instrumentBunHttpServer };

//# sourceMappingURL=bunHttpServer.js.map