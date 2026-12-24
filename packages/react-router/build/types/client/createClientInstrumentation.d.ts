import type { ClientInstrumentation } from 'react-router';
/**
 * Options for creating BugTrack client instrumentation.
 */
export interface CreateBugTrackClientInstrumentationOptions {
    /**
     * Whether to capture errors from loaders/actions automatically.
     * Set to `false` to avoid duplicates if using custom error handlers.
     * @default true
     */
    captureErrors?: boolean;
}
/**
 * Creates a BugTrack client instrumentation for React Router's instrumentation API.
 */
export declare function createBugTrackClientInstrumentation(options?: CreateBugTrackClientInstrumentationOptions): ClientInstrumentation;
/**
 * Check if React Router's instrumentation API is being used on the client.
 */
export declare function isClientInstrumentationApiUsed(): boolean;
/**
 * Check if React Router's instrumentation API's navigate hook was invoked.
 */
export declare function isNavigateHookInvoked(): boolean;
//# sourceMappingURL=createClientInstrumentation.d.ts.map