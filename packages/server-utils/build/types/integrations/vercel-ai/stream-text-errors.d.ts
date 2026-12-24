import type { VercelAiTracingChannelFactory } from './vercel-ai-dc-subscriber';
/**
 * Capture the errors of `streamText` calls that have no `onError`. `streamText` never throws them: it puts them in the
 * stream and by default only logs them. An app that sets `onError` handles them itself, so its calls are left alone.
 */
export declare function subscribeStreamTextErrors(tracingChannel: VercelAiTracingChannelFactory, channelName: string): void;
//# sourceMappingURL=stream-text-errors.d.ts.map