type ReportTypes = 'crash' | 'deprecation' | 'intervention';
interface ReportingObserverOptions {
    types?: ReportTypes[];
}
/**
 * Captures reports from the browser's Reporting API, such as deprecation warnings, browser interventions and
 * crashes, as BugTrack events.
 */
export declare const reportingObserverIntegration: (options?: ReportingObserverOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "ReportingObserver";
};
export {};
//# sourceMappingURL=reportingobserver.d.ts.map