type GlobalHandlersIntegrationsOptionKeys = 'error' | 'unhandledrejection';
type GlobalHandlersIntegrations = Record<GlobalHandlersIntegrationsOptionKeys, boolean>;
/**
 * Instruments global `error` and `unhandledrejection` listeners.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.globalHandlersIntegration(),
 *   ],
 * })
 * ```
 */
export declare const globalHandlersIntegration: (options?: GlobalHandlersIntegrations | undefined) => import("@bugtrack/core").Integration & {
    name: "GlobalHandlers";
};
export {};
