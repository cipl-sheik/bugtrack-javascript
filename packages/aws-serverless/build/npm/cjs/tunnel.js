let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("./debug-build.js");
// src/tunnel.ts
/**
* Answers a managed tunnel request that came in as an HTTP event, before the handler runs. Lambda runs no HTTP server,
* so `wrapHandler` answers it from the handler invocation. Returns `undefined` for every other event.
*
* It never throws. Until a request is claimed, a failure hands the event to the handler. Once claimed, it ends in a
* 500 instead, or a 502 when BugTrack's answer breaks off.
*/
function handleTunnelEvent(event) {
	const request = toTunnelRequest(event);
	if (!request) return;
	const handled = (0, _bugtrack_core_server.handleServedTunnelRequest)(request);
	if (!handled) return;
	const httpEvent = event;
	return handled.then(async (response) => {
		const body = await response.text().catch(() => void 0);
		if (body === void 0) return {
			statusCode: 502,
			body: "",
			isBase64Encoded: false
		};
		return toHttpResult(response, body, !!httpEvent.multiValueHeaders);
	}).catch(() => ({
		statusCode: 500,
		body: "",
		isBase64Encoded: false
	}));
}
/**
* Answers a managed tunnel request for a streaming handler, writing the answer to its response stream. Returns
* `undefined` for every other event, or when the runtime has no `awslambda.HttpResponseStream`.
*/
function handleStreamingTunnelEvent(event, responseStream) {
	if (typeof awslambda === "undefined" || !awslambda?.HttpResponseStream) return;
	const request = toTunnelRequest(event);
	const handled = request && (0, _bugtrack_core_server.handleServedTunnelRequest)(request);
	if (!handled) return;
	return handled.then(async (response) => {
		const body = await response.arrayBuffer().catch(() => void 0);
		if (!body) {
			awslambda.HttpResponseStream.from(responseStream, {
				statusCode: 502,
				headers: {}
			}).end();
			return;
		}
		awslambda.HttpResponseStream.from(responseStream, {
			statusCode: response.status,
			headers: (0, _bugtrack_core_server.pickForwardedHeaders)(response)
		}).end(new Uint8Array(body));
	}).catch((error) => {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("BugTrack tunnel: failed to answer a streaming tunnel request", error);
		try {
			awslambda?.HttpResponseStream.from(responseStream, {
				statusCode: 500,
				headers: {}
			}).end();
		} catch {
			responseStream.end();
		}
	});
}
/**
* Builds a `Request` from an HTTP event that targets the tunnel, or returns `undefined`. Matches on the method and
* path first, so no other event's body gets decoded.
*/
function toTunnelRequest(event) {
	try {
		if (!event || typeof event !== "object") return;
		const httpEvent = event;
		const method = httpEvent.requestContext?.http?.method ?? httpEvent.httpMethod;
		const paths = typeof httpEvent.rawPath === "string" ? [`${httpEvent.rawPath}${httpEvent.rawQueryString ? `?${httpEvent.rawQueryString}` : ""}`] : [httpEvent.requestContext?.path, httpEvent.path];
		const path = method && paths.find((candidate) => candidate && (0, _bugtrack_core_server.isServedTunnelRequest)({
			method,
			url: candidate
		}));
		if (!method || !path) return;
		const headers = new Headers();
		for (const [name, value] of Object.entries(httpEvent.headers ?? {})) if (value !== void 0) headers.set(name, value);
		for (const [name, values] of Object.entries(httpEvent.multiValueHeaders ?? {})) if (values?.length && !headers.has(name)) headers.set(name, values.join(", "));
		const body = httpEvent.body ? httpEvent.isBase64Encoded ? Uint8Array.from(atob(httpEvent.body), (char) => char.charCodeAt(0)) : new TextEncoder().encode(httpEvent.body) : /* @__PURE__ */ new Uint8Array(0);
		headers.set("content-length", String(body.length));
		return new Request(`https://${headers.get("host") || "localhost"}${path}`, {
			method,
			headers,
			body
		});
	} catch (error) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("BugTrack tunnel: failed to read a Lambda event", error);
		return;
	}
}
function toHttpResult(response, body, multiValueHeaders) {
	const headers = (0, _bugtrack_core_server.pickForwardedHeaders)(response);
	return {
		statusCode: response.status,
		...multiValueHeaders ? { multiValueHeaders: Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, [value]])) } : { headers },
		body,
		isBase64Encoded: false
	};
}
exports.handleStreamingTunnelEvent = handleStreamingTunnelEvent;
exports.handleTunnelEvent = handleTunnelEvent;

//# sourceMappingURL=tunnel.js.map