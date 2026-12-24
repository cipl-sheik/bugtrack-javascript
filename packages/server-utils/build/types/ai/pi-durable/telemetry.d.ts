import type { Scope } from '@bugtrack/core';
import type { PiTelemetryCarrier, PiTelemetrySpan } from './types';
/**
 * A pi-telemetry adapter that records nothing. It only carries the BugTrack trace of the code that
 * submits an input, the conversation id the app set there, and whether the input is for a subagent, to
 * the task phases that run it: pi-durable stores what `inject()` returns with the submission and its
 * tasks, and gives it back to `extract()` when a phase starts, also after a restart.
 */
export declare function createPiDurableTelemetry(isSubagent: (conversationId: unknown) => boolean): PiTelemetrySpan;
/** The trace that `context`, the context of a task phase, carries from the submission of its input. */
export declare function getTraceCarrier(context: unknown): PiTelemetryCarrier | undefined;
/** The id that the app set with `BugTrack.setConversationId()` in the code that submitted the input. */
export declare function getAppConversationId(carrier: PiTelemetryCarrier | undefined): string | undefined;
/** Whether the input was submitted to a conversation that a tool call created. */
export declare function isSubagentInput(carrier: PiTelemetryCarrier | undefined): boolean;
/**
 * Set the conversation id of a phase on its current scope. An input that a tool submits there does not
 * take this id over: an id of the app is on the isolation scope, where the tool can also set another
 * one, and an id of pi-durable belongs to one conversation only.
 */
export declare function setInferredConversationId(scope: Scope, conversationId: string): void;
//# sourceMappingURL=telemetry.d.ts.map