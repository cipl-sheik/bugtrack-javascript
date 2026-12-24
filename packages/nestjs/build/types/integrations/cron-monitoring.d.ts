import type { Client, MonitorConfig } from '@bugtrack/core';
export interface NestCronMonitoringOptions {
    /**
     * Send check-ins for every `@Cron()` method of `@nestjs/schedule`. The monitor slug is the `name`
     * option of `@Cron()`, or `ClassName.methodName`. Methods with `@BugTrackCron()` keep their own slug.
     * Methods whose schedule BugTrack can't represent, like every 10 seconds, are not monitored.
     * BugTrack cuts slugs off at 50 characters, so give `@Cron()` a `name` if the class and method names are long.
     *
     * Defaults to `false`.
     */
    monitorCronJobs?: boolean;
    /**
     * Monitor slugs not to monitor when `monitorCronJobs` is enabled. Strings must match the slug exactly.
     */
    excludeCronJobs?: Array<string | RegExp>;
}
interface CronMonitor {
    slug: string;
    config: MonitorConfig;
}
/** Enables `@Cron()` monitoring for the client. */
export declare function setCronMonitoringOptions(client: Client, options: NestCronMonitoringOptions): void;
/**
 * Sets up `monitorCronJobs` for a method `@Cron()` just decorated, keyed by its `@Cron()` options, which
 * decorators above it copy. A `@BugTrackCron()` below marks the options instead, so the method keeps its own slug.
 */
export declare function registerCronMonitor(method: object, handler: object, cronArgs: unknown[], target: unknown, propertyKey: string | symbol | undefined, scheduleVersion?: string): void;
/** The monitor a run of this `@Cron()` method sends check-ins for, if any. */
export declare function resolveCronMonitor(method: object): CronMonitor | undefined;
export {};
//# sourceMappingURL=cron-monitoring.d.ts.map