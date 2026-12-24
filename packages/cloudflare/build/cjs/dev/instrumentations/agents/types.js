let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../../debug-build.js");
// src/instrumentations/agents/types.ts
const AGENT_SPAN_ORIGIN = "auto.faas.cloudflare.agents";
/** DO storage key under which the conversation id is persisted so it survives hibernation. */
const AGENT_CONVERSATION_ID_STORAGE_KEY = "__BUGTRACK_AGENT_CONVERSATION_ID__";
/**
* Instance keys for our conversation-id bookkeeping, keyed by symbol so the state stays invisible
* to anything enumerating the user-owned agent instance (`Object.keys`, `JSON.stringify`, spread).
* Exported because the exported `AgentInternals` interface references them.
*/
const AGENT_CONVERSATION_ID_SYMBOL = Symbol("bugtrackAgentConversationId");
const AGENT_APPLIED_CONVERSATION_ID_SYMBOL = Symbol("bugtrackAgentAppliedConversationId");
/** Reads best-effort agent identity attributes from the instance, tolerating missing internals. */
function getAgentAttributes(instance) {
	const attributes = {};
	const agentClass = instance._ParentClass?.name;
	if (typeof agentClass === "string" && agentClass) attributes[_bugtrack_conventions_attributes.GEN_AI_AGENT_NAME] = agentClass;
	return attributes;
}
/**
* Persists the conversation id to Durable Object storage, so it survives hibernation, and updates
* the in-memory cache synchronously so the current wake is immediately consistent even if the
* write fails. Uses the async storage API, which exists on KV- and SQLite-backed DOs alike.
* The write is fire-and-forget: DO storage writes are tracked by the runtime and land without
* awaiting (`waitUntil` is a no-op in Durable Objects), and the catch keeps a rejection from
* surfacing as unhandled — a failed write just means the next wake starts a new conversation,
* which must never throw into user code. Uses the original uninstrumented storage so internal
* bookkeeping doesn't create spans.
*/
function storeAgentConversationId(instance, conversationId) {
	instance[AGENT_CONVERSATION_ID_SYMBOL] = conversationId;
	const storage = resolveStorage(instance);
	if (!storage) return;
	try {
		storage.put(AGENT_CONVERSATION_ID_STORAGE_KEY, conversationId).catch((error) => require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[BugTrack] Failed to persist agent conversation id", error));
	} catch (error) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[BugTrack] Failed to persist agent conversation id", error);
	}
}
/**
* Sets the agent instance's conversation id on the active scope for the duration of the
* surrounding unit of work (chat turn, callable RPC call, HTTP request). In the Agents model one
* instance is one long-lived conversation, so the id is minted once per instance and persisted to
* DO storage — for chat and plain agents alike, since plain agents run LLM calls too (e.g. inside
* `@callable()` methods). The instance `name` is deliberately not used: it is caller-chosen and can
* be a stable, guessable, or shared value, whereas a conversation id should identify exactly one
* conversation. Clearing the chat rotates it (see `storeAgentConversationId`) so subsequent LLM
* calls group under the fresh conversation.
*
* Every handler wrapper awaits this before invoking the original, so the id is on the scope before
* the unit of work — and any `gen_ai` span it creates — starts. Only the first unit of work per wake
* pays the storage read; the rest resolve from the in-memory cache. Awaiting is safe on all three
* paths because the `agents` `Agent` constructor already replaces `onMessage` and `onRequest` with
* `async` wrappers of its own, and `onChatMessage` is async by contract, so every caller upstream
* already handles a promise.
*
* An id the user set explicitly outranks this inferred one, in either order: a `setConversationId()`
* call that already happened is detected here and left alone, and one made inside the handler lands
* on the same scope afterwards and therefore wins. That is why the write targets the isolation scope
* — it is the scope the public `BugTrack.setConversationId()` writes to, and `conversationIdIntegration`
* prefers the current scope over it, so writing there would make a user's call unoverridable.
*
* `conversationIdIntegration` reads the id off the scope at `spanStart` and stamps
* `gen_ai.conversation.id` onto AI spans created within the unit of work, correlating its model and
* tool calls.
*/
async function setAgentConversationId(instance) {
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	const existing = isolationScope.getScopeData().conversationId ?? (0, _bugtrack_core.getCurrentScope)().getScopeData().conversationId;
	if (existing && existing !== instance[AGENT_APPLIED_CONVERSATION_ID_SYMBOL]) return;
	const conversationId = instance[AGENT_CONVERSATION_ID_SYMBOL] ?? await loadAgentConversationId(instance);
	instance[AGENT_APPLIED_CONVERSATION_ID_SYMBOL] = conversationId;
	isolationScope.setConversationId(conversationId);
	isolationScope.setSDKProcessingMetadata({ inferredConversationId: conversationId });
}
/**
* Reads the persisted id into the instance cache, minting and persisting a fresh one when storage
* holds none, so subsequent units of work resolve from memory. The async `get` exists on KV- and
* SQLite-backed DOs alike, so this one path covers both.
*
* Anything already cached by the time the read lands wins over the read: that covers a rotation
* (cleared chat) racing the read, and a second concurrent unit of work that must not mint and
* persist a competing id for the same conversation.
*/
async function loadAgentConversationId(instance) {
	let stored;
	let readFailed = false;
	try {
		stored = await resolveStorage(instance)?.get(AGENT_CONVERSATION_ID_STORAGE_KEY);
	} catch (error) {
		readFailed = true;
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[BugTrack] Failed to read agent conversation id from storage", error);
	}
	const cached = instance[AGENT_CONVERSATION_ID_SYMBOL];
	if (cached !== void 0) return cached;
	if (typeof stored === "string" && stored) {
		instance[AGENT_CONVERSATION_ID_SYMBOL] = stored;
		return stored;
	}
	const conversationId = (0, _bugtrack_core.uuid4)();
	if (readFailed) instance[AGENT_CONVERSATION_ID_SYMBOL] = conversationId;
	else storeAgentConversationId(instance, conversationId);
	return conversationId;
}
/**
* Resolves the uninstrumented DO storage for internal reads/writes, so they don't create spans of
* their own. Falls back to the instance's regular storage when the uninstrumented one isn't
* exposed (e.g. when `instrumentCloudflareAgent` is used directly, without `instrumentContext`).
*/
function resolveStorage(instance) {
	return instance.ctx?.originalStorage ?? instance.ctx?.storage;
}
exports.AGENT_APPLIED_CONVERSATION_ID_SYMBOL = AGENT_APPLIED_CONVERSATION_ID_SYMBOL;
exports.AGENT_CONVERSATION_ID_STORAGE_KEY = AGENT_CONVERSATION_ID_STORAGE_KEY;
exports.AGENT_CONVERSATION_ID_SYMBOL = AGENT_CONVERSATION_ID_SYMBOL;
exports.AGENT_SPAN_ORIGIN = AGENT_SPAN_ORIGIN;
exports.getAgentAttributes = getAgentAttributes;
exports.setAgentConversationId = setAgentConversationId;
exports.storeAgentConversationId = storeAgentConversationId;

//# sourceMappingURL=types.js.map