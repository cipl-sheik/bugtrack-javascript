import type { MonitorConfig } from '@bugtrack/core';
/**
 * The monitor slug and settings for a Cron Trigger, see `cronTriggersIntegration`.
 */
export type CronTriggerMonitorSettings = {
    monitorSlug: string;
} & Omit<MonitorConfig, 'schedule' | 'timezone'>;
export interface CronTriggersOptions {
    /**
     * Chooses the monitor slug for a cron expression. It can also return an object with the `monitorSlug`
     * and other monitor settings, such as `checkinMargin` or `maxRuntime`. Returning `undefined`
     * sends no check-ins for that trigger, and so does a function that throws.
     */
    monitorSlug?: (cron: string) => string | CronTriggerMonitorSettings | undefined;
}
/** @internal Used by the scheduled handler instrumentation. */
export interface CronTriggersIntegration {
    name: string;
    startCheckIn(cron: string): ((status: 'ok' | 'error') => void) | undefined;
}
/**
 * Sends cron check-ins for every Cron Trigger run of the `scheduled` handler, with the trigger's
 * schedule, so BugTrack creates the monitor on the first run.
 *
 * Cron Triggers have no names, so map each cron expression to a slug. Without `monitorSlug`, the slug is
 * derived from the expression (`30 9 * * MON-FRI` becomes `cron-30-9-x-x-montofri`) and changes with it.
 * Workers that send to the same project get the same slug for the same expression, so they share a monitor.
 *
 * @example
 * ```ts
 * // src/monitorSlugs.ts
 * export const monitorSlugs: Record<string, string> = {
 *   '30 9 * * MON-FRI': 'daily-report',
 * };
 *
 * // src/instrument.server.ts
 * import { cronTriggersIntegration, defineCloudflareOptions } from '@bugtrack/cloudflare';
 * import { monitorSlugs } from './monitorSlugs';
 *
 * export default defineCloudflareOptions((env) => ({
 *   dsn: env.BUGTRACK_DSN,
 *   integrations: [cronTriggersIntegration({ monitorSlug: (cron) => monitorSlugs[cron] })],
 * }));
 *
 * // src/index.ts
 * import { monitorSlugs } from './monitorSlugs';
 *
 * export default {
 *   async scheduled(controller, env) {
 *     switch (monitorSlugs[controller.cron]) {
 *       case 'daily-report':
 *         // ...
 *         break;
 *     }
 *   },
 * };
 * ```
 */
export declare const cronTriggersIntegration: (options?: CronTriggersOptions | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=cronTriggers.d.ts.map