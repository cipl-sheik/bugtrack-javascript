import { type AgentInternals } from './types';
/**
 * For chat agents (`AIChatAgent` from `@cloudflare/ai-chat`), correlates each chat turn's AI spans
 * with a conversation id on the active scope.
 *
 * In the Agents model one agent instance is one long-lived conversation, so the conversation id is
 * minted once per instance and persisted to Durable Object storage, which is what carries it across
 * hibernation (that destroys the in-memory instance). When the user clears the chat, they expect a
 * fresh conversation — but recreating the Durable Object for that would also drop the MCP/OAuth
 * state stored per instance (GitHub/BugTrack sign-in). To get a fresh conversation id *without*
 * losing that state, we rotate the persisted id when the SDK reports a cleared chat.
 *
 * The id itself is not attached to spans here — `setAgentConversationId` resolves it, and the SDK's
 * `conversationIdIntegration` picks it off the scope at `spanStart` to stamp
 * `gen_ai.conversation.id` onto the AI spans created inside the turn (e.g. by the Workers AI
 * instrumentation), which correlates a turn's model and tool calls.
 *
 * Plain (non-chat) `Agent`s do not define `onChatMessage`, so they are skipped here — their unit
 * of work is the callable RPC method, where `instrumentAgentCallableRpc` sets the conversation id
 * instead.
 */
export declare function instrumentChatAgentConversation(obj: AgentInternals): void;
//# sourceMappingURL=instrumentChatAgentConversation.d.ts.map