import type { InstrumentedDurableObjectState } from '../../wrapMethodWithBugTrack';
export declare const AGENT_SPAN_ORIGIN = "auto.faas.cloudflare.agents";
/** DO storage key under which the conversation id is persisted so it survives hibernation. */
export declare const AGENT_CONVERSATION_ID_STORAGE_KEY = "__BUGTRACK_AGENT_CONVERSATION_ID__";
/**
 * Instance keys for our conversation-id bookkeeping, keyed by symbol so the state stays invisible
 * to anything enumerating the user-owned agent instance (`Object.keys`, `JSON.stringify`, spread).
 * Exported because the exported `AgentInternals` interface references them.
 */
export declare const AGENT_CONVERSATION_ID_SYMBOL: unique symbol;
export declare const AGENT_APPLIED_CONVERSATION_ID_SYMBOL: unique symbol;
/**
 * The subset of the `agents` `Agent` instance internals that we instrument. These are runtime
 * implementation details of the `agents` package (v0.13.x) rather than part of its public type
 * surface, so every access is guarded and wrapping degrades gracefully if a name changes upstream.
 */
export interface AgentInternals {
    /** Central choke-point through which all `agents:*` observability events are published. */
    _emit?: (type: string, payload?: Record<string, unknown>) => void;
    /** WebSocket message handler; dispatches `@callable()` RPC requests. */
    onMessage?: (...args: unknown[]) => unknown;
    /**
     * Chat-turn handler. Only `AIChatAgent` (from `@cloudflare/ai-chat`) defines this; a plain `Agent`
     * does not, so its presence discriminates a chat agent.
     */
    onChatMessage?: (...args: unknown[]) => unknown;
    /** HTTP request handler; the router sends every non-WebSocket request here. */
    onRequest?: (...args: unknown[]) => unknown;
    /** The user's Agent class (used by the SDK for the observability event `agent` field). */
    _ParentClass?: {
        name?: string;
    };
    /** The Agent instance name, reported as the `cloudflare.agent.name` span attribute. */
    name?: string;
    /**
     * The Durable Object state of the instance. Present on every real Agent; guarded like the other
     * internals so partially-mocked instances keep working.
     */
    ctx?: InstrumentedDurableObjectState;
    /**
     * The current conversation id for this agent instance. It is cached in memory after being loaded
     * from Durable Object storage and updated when the conversation rotates. `undefined` means storage
     * has not been read yet.
     */
    [AGENT_CONVERSATION_ID_SYMBOL]?: string;
    /**
     * The conversation id this instrumentation most recently applied to the isolation scope. It lets
     * subsequent units of work distinguish an SDK-applied id, which may be replaced after rotation,
     * from an id explicitly set by the user, which must be preserved.
     */
    [AGENT_APPLIED_CONVERSATION_ID_SYMBOL]?: string;
}
/** Reads best-effort agent identity attributes from the instance, tolerating missing internals. */
export declare function getAgentAttributes(instance: AgentInternals): Record<string, string>;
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
export declare function storeAgentConversationId(instance: AgentInternals, conversationId: string): void;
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
export declare function setAgentConversationId(instance: AgentInternals): Promise<void>;
//# sourceMappingURL=types.d.ts.map