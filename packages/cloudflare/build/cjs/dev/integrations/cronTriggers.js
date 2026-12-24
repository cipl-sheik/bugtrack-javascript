let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
// src/integrations/cronTriggers.ts
const INTEGRATION_NAME = "CronTriggers";
const SLUG_TOKENS = {
	" ": "-",
	"*": "x",
	",": "_",
	"-": "to",
	"/": "by"
};
/**
* Derives a monitor slug from a cron expression, e.g. `30 9 * * MON-FRI` -> `cron-30-9-x-x-montofri`.
*
* A hash of the expression is appended when it has any other characters or the slug would be
* longer than 50 characters, so different expressions don't share a slug.
*/
function cronToMonitorSlug(cron) {
	const expression = cron.trim().toLowerCase().split(/\s+/).join(" ");
	const slug = `cron-${expression.replace(/[ *,\-/]/g, (char) => SLUG_TOKENS[char])}`;
	if (/^[a-z0-9_-]{1,50}$/.test(slug)) return slug;
	let hash = 0;
	for (let i = 0; i < expression.length; i++) hash = (hash * 31 + expression.charCodeAt(i)) % 0x7fffffff;
	return `${slug.replace(/[^a-z0-9_-]+/g, "-").slice(0, 43)}-${hash.toString(36)}`;
}
const WEEKDAYS = [
	"SUN",
	"MON",
	"TUE",
	"WED",
	"THU",
	"FRI",
	"SAT"
];
function weekdayIndex(value) {
	return /^[1-7]$/.test(value) ? Number(value) - 1 : WEEKDAYS.indexOf(value.toUpperCase());
}
function convertWeekdayItem(item) {
	const match = item.match(/^(\*|\w+)(?:-(\w+))?(?:\/(\d+))?$/);
	if (!match) return;
	const [, from, to, step] = match;
	if (step && !(Number(step) > 0)) return;
	if (from === "*") return to ? void 0 : item;
	const start = weekdayIndex(from);
	const end = to ? weekdayIndex(to) : step ? 6 : start;
	if (start < 0 || end < start) return;
	if (start === end) return WEEKDAYS[start];
	const days = `${WEEKDAYS[start]}-${WEEKDAYS[end]}`;
	return step ? `${days}/${step}` : days;
}
/**
* Converts a Cloudflare cron expression into a crontab BugTrack accepts, which numbers weekdays from
* 0 = Sunday. Returns `undefined` if the day fields can't be converted.
*/
function cloudflareCronToCrontab(cron) {
	const fields = cron.trim().split(/\s+/);
	const [, , dayOfMonth = "", , dayOfWeek = ""] = fields;
	if (fields.length !== 5 || /[w?]|l-/i.test(dayOfMonth) || dayOfMonth !== "*" && dayOfWeek !== "*" && (dayOfMonth.startsWith("*") || dayOfWeek.startsWith("*"))) return;
	const weekdays = dayOfWeek.split(",").map(convertWeekdayItem);
	return weekdays.includes(void 0) ? void 0 : [...fields.slice(0, 4), weekdays.join(",")].join(" ");
}
const _cronTriggersIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		startCheckIn(cron) {
			if (!cron) return;
			let monitor;
			try {
				monitor = options.monitorSlug ? options.monitorSlug(cron) : cronToMonitorSlug(cron);
			} catch (e) {
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Cron Triggers] \`monitorSlug\` threw for "${cron}", sending no check-ins:`, e);
				return;
			}
			if (!monitor) return;
			const { monitorSlug, ...monitorSettings } = typeof monitor === "string" ? { monitorSlug: monitor } : monitor;
			if (!monitorSlug) return;
			const crontab = cloudflareCronToCrontab(cron);
			if (!crontab) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Cron Triggers] Can't convert "${cron}" to a BugTrack schedule, sending check-ins without a schedule or the other monitor settings.`);
			const checkInId = (0, _bugtrack_core.captureCheckIn)({
				monitorSlug,
				status: "in_progress"
			}, crontab ? {
				...monitorSettings,
				schedule: {
					type: "crontab",
					value: crontab
				}
			} : void 0);
			const startTime = (0, _bugtrack_core.timestampInSeconds)();
			return (status) => {
				(0, _bugtrack_core.captureCheckIn)({
					monitorSlug,
					status,
					checkInId,
					duration: (0, _bugtrack_core.timestampInSeconds)() - startTime
				});
			};
		}
	};
});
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
const cronTriggersIntegration = (0, _bugtrack_core.defineIntegration)(_cronTriggersIntegration);
exports.cronTriggersIntegration = cronTriggersIntegration;

//# sourceMappingURL=cronTriggers.js.map