import type { MonitorConfig } from '@bugtrack/core';
/**
 * Monitor settings for `@BugTrackCron` whose schedule and time zone come from the `@Cron()` decorator
 * of `@nestjs/schedule` on the same method. Set `fromCronDecorator: false` to not send them.
 */
export type BugTrackCronMonitorSettings = Omit<MonitorConfig, 'schedule' | 'timezone'> & {
    schedule?: never;
    timezone?: never;
    fromCronDecorator?: boolean;
};
/**
 * A decorator wrapping the native nest Cron decorator, sending check-ins to BugTrack.
 *
 * Unless a monitor config with a `schedule` is passed, the schedule and time zone of the method's
 * `@Cron()` decorator are sent with each check-in, so BugTrack can create the monitor on the first run.
 */
export declare const BugTrackCron: (monitorSlug: string, monitorConfig?: (MonitorConfig & {
    fromCronDecorator?: never;
}) | BugTrackCronMonitorSettings) => MethodDecorator;
interface NestCronOptions {
    cronTime?: unknown;
    timeZone?: unknown;
    utcOffset?: unknown;
}
/**
 * Converts the options `@Cron()` stores as metadata into a BugTrack monitor config.
 * Returns `undefined` for schedules BugTrack can't represent.
 */
export declare function nestCronOptionsToMonitorConfig(cronOptions: NestCronOptions, scheduleVersion: string | undefined): MonitorConfig | undefined;
/**
 * A decorator usable to wrap arbitrary functions with spans.
 */
export declare function BugTrackTraced(op?: string): (_target: unknown, propertyKey: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
/**
 * A decorator to wrap user-defined exception filters and add BugTrack error reporting.
 */
export declare function BugTrackExceptionCaptured(): (target: unknown, propertyKey: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
export {};
//# sourceMappingURL=decorators.d.ts.map