const require_instrumentAgentCallableRpc = require("./instrumentAgentCallableRpc.js");
const require_instrumentAgentRequestConversation = require("./instrumentAgentRequestConversation.js");
const require_instrumentChatAgentConversation = require("./instrumentChatAgentConversation.js");
// src/instrumentations/agents/index.ts
/**
* Instruments an instance of a Cloudflare [`agents`](https://www.npmjs.com/package/agents) `Agent`
* with BugTrack, adding telemetry that is specific to the Agent's runtime behavior:
*
* - **Callable RPC spans** — a span (op `rpc`) for each `@callable()` method invoked over WebSocket.
* - **Conversation correlation** — sets the conversation id on the scope for each unit of agent
*   work — chat turn, callable RPC call, or HTTP request — so `gen_ai` spans created within it are
*   correlated, for chat and plain agents alike. The id is minted once per agent instance and
*   rotated when the chat is cleared (the `message:clear` observability event); it is persisted to
*   Durable Object storage so it survives hibernation.
*
* It only hooks the `agents` package internals and uses BugTrack's tracing primitives. On Cloudflare
* Workers, prefer `instrumentAgentWithBugTrack`, which additionally instruments the Durable Object
* handlers and initializes the SDK; that function calls this one internally.
*
* The hooks replace own-properties on the instance and defer to the original implementation, so
* they compose with any other instrumentation applied to the same instance.
*
* @param agent The `agents` `Agent` instance to instrument.
* @returns The same instance, instrumented.
*
* @internal Use `instrumentAgentWithBugTrack` instead — this is called internally by it.
*/
function instrumentCloudflareAgent(agent) {
	const internals = agent;
	require_instrumentAgentCallableRpc.instrumentAgentCallableRpc(internals);
	require_instrumentChatAgentConversation.instrumentChatAgentConversation(internals);
	require_instrumentAgentRequestConversation.instrumentAgentRequestConversation(internals);
	return agent;
}
exports.instrumentCloudflareAgent = instrumentCloudflareAgent;

//# sourceMappingURL=index.js.map