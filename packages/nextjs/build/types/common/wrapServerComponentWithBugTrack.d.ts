import type { ServerComponentContext } from '../common/types';
/**
 * Wraps an `app` directory server component with BugTrack error instrumentation.
 */
export declare function wrapServerComponentWithBugTrack<F extends (...args: any[]) => any>(appDirComponent: F, context: ServerComponentContext): F;
//# sourceMappingURL=wrapServerComponentWithBugTrack.d.ts.map