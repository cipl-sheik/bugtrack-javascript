import type { VercelEdgeOptions } from '@bugtrack/vercel-edge';
export * from '@bugtrack/vercel-edge';
export * from '../common';
export { captureUnderscoreErrorException } from '../common/pages-router-instrumentation/_error';
export { pinoIntegration } from '../common/pinoIntegrationShim';
export { vercelAIIntegration } from '../common/vercelAIIntegrationShim';
export { startSpan, startSpanManual, startInactiveSpan } from '../common/utils/nextSpan';
export { wrapApiHandlerWithBugTrack } from './wrapApiHandlerWithBugTrack';
export type EdgeOptions = VercelEdgeOptions;
/** Inits the BugTrack NextJS SDK on the Edge Runtime. */
export declare function init(options?: VercelEdgeOptions): void;
//# sourceMappingURL=index.d.ts.map