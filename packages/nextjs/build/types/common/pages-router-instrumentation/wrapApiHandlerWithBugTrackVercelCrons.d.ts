import type { VercelCronsConfig } from '../types';
/**
 * Wraps a function with BugTrack crons instrumentation by automatically sending check-ins for the given Vercel crons config.
 */
export declare function wrapApiHandlerWithBugTrackVercelCrons<F extends (...args: any[]) => any>(handler: F, vercelCronsConfig: VercelCronsConfig): F;
//# sourceMappingURL=wrapApiHandlerWithBugTrackVercelCrons.d.ts.map