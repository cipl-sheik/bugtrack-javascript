import type { ScheduleChange } from '../utils/cronMonitoring';
export interface CronJobIntegrationOptions {
    /** Job names not to monitor. Strings must match the name exactly. */
    excludeJobs?: Array<string | RegExp>;
}
/**
 * Sends Crons check-ins for every `CronJob` (`cron` >=4.3 <6) that has a `name`. The monitor slug is the job name.
 * Jobs without a name, one-off jobs, and jobs with a schedule Crons can't express are not monitored. Requires the
 * BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const cronJobIntegration: (options?: CronJobIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "CronJob";
};
/** Sets the new time's config after `job.setTime(cronTime)`. Without one, the job doesn't check in. */
export declare function onSetTime({ arguments: [cronTime], self }: ScheduleChange): void;
//# sourceMappingURL=cron.d.ts.map