let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../../debug-build.js");
const require_types = require("./types.js");
// src/instrumentations/agents/instrumentAgentCallableRpc.ts
/**
* Wraps the Agent's `onMessage` handler to create a span for each `@callable()` RPC invocation.
* RPC requests arrive as WebSocket messages, so this span nests under the active transaction for
* the WebSocket message (on Cloudflare, the instrumented Durable Object `webSocketMessage` hook).
*
* Also sets the conversation id on the scope for the duration of the call: callable methods are the
* unit of work for plain (non-chat) agents, which run LLM calls just like chat turns do. It is
* awaited so the id is on the scope before the method body creates any span; the `agents`
* `onMessage` own property this wraps is already `async`, so the promise return is nothing new to
* the WebSocket dispatch upstream.
*/
function instrumentAgentCallableRpc(obj) {
	const original = obj.onMessage;
	if (typeof original !== "function") {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[BugTrack] Agent `onMessage` not found — callable RPC span instrumentation skipped.");
		return;
	}
	obj.onMessage = new Proxy(original, { apply(target, thisArg, args) {
		const method = extractCallableMethod(args[1]);
		if (!method) return Reflect.apply(target, thisArg, args);
		return (0, _bugtrack_core.startSpan)({
			name: method,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.RPC,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: require_types.AGENT_SPAN_ORIGIN,
				...require_types.getAgentAttributes(thisArg)
			}
		}, async () => {
			await require_types.setAgentConversationId(thisArg);
			return Reflect.apply(target, thisArg, args);
		});
	} });
}
/** Extracts the RPC method name from a WebSocket message, mirroring the SDK's `isRPCRequest`. */
function extractCallableMethod(message) {
	const text = typeof message === "string" ? message : message instanceof ArrayBuffer ? new TextDecoder().decode(message) : void 0;
	if (!text) return;
	try {
		const parsed = JSON.parse(text);
		if (parsed.type === "rpc" && typeof parsed.method === "string" && Array.isArray(parsed.args)) return parsed.method;
	} catch {}
}
exports.instrumentAgentCallableRpc = instrumentAgentCallableRpc;

//# sourceMappingURL=instrumentAgentCallableRpc.js.map