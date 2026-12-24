import type { PiDurableOptions } from '../ai/pi-durable';
/**
 * Adds tracing for pi-durable (`@earendil-works/pi-durable` >=1 <2, experimental API) agent runs and their tool calls.
 * Model calls are traced by `piAiIntegration`. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler
 * plugin.
 *
 * To group runs into a conversation of your own, call `BugTrack.setConversationId()` before you submit an input
 * (`@earendil-works/pi-durable` >=1.4 <2). Agents that run on the `PiHarness` of Cloudflare's Agents SDK
 * (`agents` >=0.35 <1) get the `agentName` you give it.
 *
 * @example
 * ```ts
 * BugTrack.setConversationId(ticketKey);
 * await conversation.submit({ type: 'input', content: 'Review the fix.' }, context);
 * ```
 */
export declare const piDurableIntegration: (options?: PiDurableOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "PiDurable";
};
//# sourceMappingURL=pi-durable.d.ts.map