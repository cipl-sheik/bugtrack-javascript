import type { ServerInstrumentation } from 'react-router';
export { isInstrumentationApiUsed } from './serverGlobals';
/**
 * Options for creating BugTrack server instrumentation.
 */
export interface CreateBugTrackServerInstrumentationOptions {
    /**
     * Whether to capture errors from loaders/actions automatically.
     * @default true
     */
    captureErrors?: boolean;
}
/**
 * Creates a BugTrack server instrumentation for React Router's instrumentation API.
 */
export declare function createBugTrackServerInstrumentation(options?: CreateBugTrackServerInstrumentationOptions): ServerInstrumentation;
//# sourceMappingURL=createServerInstrumentation.d.ts.map