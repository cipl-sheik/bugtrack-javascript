import type { Integration } from '@bugtrack/core';
declare const FEEDBACK_INTEGRATION_METHODS: readonly ['attachTo', 'createForm', 'createWidget', 'remove'];
type FeedbackSpecificMethods = Record<(typeof FEEDBACK_INTEGRATION_METHODS)[number], () => void>;
interface FeedbackIntegration extends Integration, FeedbackSpecificMethods {
}
/**
 * This is a shim for the Feedback integration.
 * It is needed in order for the CDN bundles to continue working when users add/remove feedback
 * from it, without changing their config. This is necessary for the loader mechanism.
 */
export declare const feedbackIntegrationShim: ((_options: unknown) => FeedbackIntegration) & {
    _isShim: boolean;
};
export {};
//# sourceMappingURL=Feedback.d.ts.map