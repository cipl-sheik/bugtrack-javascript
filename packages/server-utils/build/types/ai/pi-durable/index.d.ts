import type { GenAiSpanHooks } from '../core/span-hooks';
import type { GenAiCallOptions } from '../core/utils';
import type { PiAssistantMessage } from '../pi-ai/types';
import type { PiDurableCallInfo, PiHarnessOptions, PiToolExecutionResult } from './types';
/**
 * The span hooks run for the `gen_ai.chat` spans of the model requests, which pi-ai reports, and for
 * the tool spans. `onSpanStart` runs in the scopes of the task phase, not in those of the code that
 * submitted the input. `onSpanEnd` gets the `AssistantMessage` of a model request, and what
 * `tool.execute()` returned for a tool call. A tool call still running when the Harness closes does
 * not run `onSpanEnd`.
 */
export type PiDurableOptions = GenAiCallOptions<PiDurableCallInfo> & GenAiSpanHooks<PiDurableCallInfo, PiAssistantMessage | PiToolExecutionResult>;
/**
 * Return pi-durable `HarnessOptions` whose task phases and tool calls are traced. The caller's
 * `registry` object is wrapped, never modified. The result has the caller's options as prototype:
 * pi-durable reads `settings`, `env` and `conversationCreated` at every use, so they stay live,
 * getters included.
 *
 * Spans:
 * - `gen_ai.invoke_agent` for each run, or a child of the tool call that created the conversation
 *   for a subagent. With pi-durable 1.4.0 and later, a run continues the trace of the span that was
 *   active when its input was submitted, also in another process or after a restart. A run with no
 *   such span starts a new trace;
 * - `gen_ai.chat` for each model request, under its run, from `piAiIntegration`;
 * - `gen_ai.execute_tool` for each tool call, under its run.
 *
 * The scheduler starts task phases from whichever async context last woke it, often an unrelated
 * request. Every phase therefore runs in its run's own scopes and trace, never in the ones it
 * inherits.
 *
 * An input also carries the conversation id that the app set with `BugTrack.setConversationId()` where
 * it submitted the input. Its run uses that id instead of the session id of pi-durable.
 *
 * An app that passes its own `telemetry` keeps it. Its runs start new traces and do not get the
 * conversation id of the app.
 *
 * pi-durable has no agent name. `agentName` is the name a framework on top of it, such as `PiHarness`
 * of Cloudflare's Agents SDK, gives the agent of the conversations that no tool call created.
 */
export declare function instrumentPiDurableHarnessOptions<T extends PiHarnessOptions>(harnessOptions: T, options?: PiDurableOptions, agentName?: string): T;
/**
 * End the open runs and tool calls of `harness` when it closes. Closing stops the scheduler without
 * settling the inputs in flight, so nothing else would end their spans, and the maps that track
 * them would keep the spans for the lifetime of the process. A run whose ending commit is still in
 * flight ends with that commit's status.
 */
export declare function endRunsOnClose(harnessOptions: PiHarnessOptions, harness: unknown): void;
//# sourceMappingURL=index.d.ts.map