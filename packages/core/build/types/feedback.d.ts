import type { EventHint } from './types/event';
import type { SendFeedbackParams } from './types/feedback';
/**
 * Send user feedback to BugTrack.
 */
export declare function captureFeedback(params: SendFeedbackParams, hint?: EventHint & {
    includeReplay?: boolean;
}, scope?: import("./scope").Scope): string;
//# sourceMappingURL=feedback.d.ts.map