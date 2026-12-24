import { debug, getClient, stringMatchesSomePattern } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
import { nestCronOptionsToMonitorConfig } from "../decorators.js";
import { getCronOptions, isBugTrackCronMethod, markBugTrackCronMethod } from "./helpers.js";
// src/integrations/cron-monitoring.ts
const MONITORING_OPTIONS = /* @__PURE__ */ new WeakMap();
/** Enables `@Cron()` monitoring for the client. */
function setCronMonitoringOptions(client, options) {
	if (options.monitorCronJobs) MONITORING_OPTIONS.set(client, options);
}
const CRON_MONITORS = /* @__PURE__ */ new WeakMap();
/**
* Sets up `monitorCronJobs` for a method `@Cron()` just decorated, keyed by its `@Cron()` options, which
* decorators above it copy. A `@BugTrackCron()` below marks the options instead, so the method keeps its own slug.
*/
function registerCronMonitor(method, handler, cronArgs, target, propertyKey, scheduleVersion) {
	if (isBugTrackCronMethod(handler)) {
		markBugTrackCronMethod(method);
		return;
	}
	const options = getCronOptions(method);
	if (options) CRON_MONITORS.set(options, makeCronMonitorResolver(cronArgs, target, propertyKey, scheduleVersion));
}
/** The monitor a run of this `@Cron()` method sends check-ins for, if any. */
function resolveCronMonitor(method) {
	const options = getCronOptions(method);
	return options && CRON_MONITORS.get(options)?.(method);
}
function makeCronMonitorResolver(cronArgs, target, propertyKey, scheduleVersion) {
	let monitor;
	return (method) => {
		const client = getClient();
		const options = client && MONITORING_OPTIONS.get(client);
		if (!options) return;
		if (monitor === void 0) try {
			monitor = isBugTrackCronMethod(method) ? null : getCronMonitor(cronArgs, target, propertyKey, scheduleVersion);
		} catch (e) {
			DEBUG_BUILD && debug.error("[Nest] Failed to set up the cron monitor:", e);
			monitor = null;
		}
		if (!monitor || stringMatchesSomePattern(monitor.slug, options.excludeCronJobs, true)) return;
		return monitor;
	};
}
function getCronMonitor([cronTime, cronOptions], target, propertyKey, scheduleVersion) {
	if (typeof cronTime !== "string") return null;
	const options = cronOptions && typeof cronOptions === "object" ? cronOptions : {};
	const className = target?.constructor?.name;
	const slug = typeof options.name === "string" && options.name ? options.name : typeof className === "string" && className && propertyKey !== void 0 ? `${className}.${String(propertyKey)}` : void 0;
	if (!slug) {
		DEBUG_BUILD && debug.warn("[Nest] Not monitoring a @Cron() method without a name.");
		return null;
	}
	const config = nestCronOptionsToMonitorConfig({
		...options,
		cronTime
	}, scheduleVersion);
	if (!config) {
		DEBUG_BUILD && debug.log(`[Nest] Not monitoring ${slug}: BugTrack can't represent its schedule.`);
		return null;
	}
	return {
		slug,
		config
	};
}
export { registerCronMonitor, resolveCronMonitor, setCronMonitoringOptions };

//# sourceMappingURL=cron-monitoring.js.map