import type { EdgeRouteHandler } from './types';
/**
 * Wraps a Next.js edge route handler with BugTrack error monitoring.
 */
export declare function wrapApiHandlerWithBugTrack<H extends EdgeRouteHandler>(handler: H, parameterizedRoute: string): (...params: Parameters<H>) => Promise<ReturnType<H>>;
//# sourceMappingURL=wrapApiHandlerWithBugTrack.d.ts.map