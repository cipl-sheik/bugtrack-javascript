import { BUGTRACK_OP, BUGTRACK_ORIGIN, CODE_FUNCTION_NAME } from "@bugtrack/conventions/attributes";
import { captureException, debug } from "@bugtrack/core";
import * as BugTrack from "@bugtrack/node";
import { startSpan as startSpan$1 } from "@bugtrack/node";
import { _INTERNAL_cronExpressionToMonitorConfig } from "@bugtrack/server-utils";
import { DEBUG_BUILD } from "./debug-build.js";
import { isExpectedError, markCatchReportsExceptions } from "./helpers.js";
import { copyDecoratorState, getNestScheduleVersion, markBugTrackCronMethod } from "./integrations/helpers.js";
// src/decorators.ts
/**
* A decorator wrapping the native nest Cron decorator, sending check-ins to BugTrack.
*
* Unless a monitor config with a `schedule` is passed, the schedule and time zone of the method's
* `@Cron()` decorator are sent with each check-in, so BugTrack can create the monitor on the first run.
*/
const BugTrackCron = (monitorSlug, monitorConfig) => {
	return (target, propertyKey, descriptor) => {
		const originalMethod = descriptor.value;
		let resolvedMonitorConfig;
		let isolateTraceWithoutConfig = false;
		let resolved = false;
		const wrappedMethod = function(...args) {
			if (!resolved) {
				resolved = true;
				resolvedMonitorConfig = resolveMonitorConfig(monitorSlug, monitorConfig, [wrappedMethod, target?.[propertyKey]]);
				isolateTraceWithoutConfig = !resolvedMonitorConfig && !!monitorConfig?.isolateTrace;
			}
			const runWithMonitor = () => BugTrack.withMonitor(monitorSlug, () => {
				return originalMethod.apply(this, args);
			}, resolvedMonitorConfig);
			return isolateTraceWithoutConfig ? BugTrack.startNewTrace(runWithMonitor) : runWithMonitor();
		};
		descriptor.value = wrappedMethod;
		copyFunctionNameAndMetadata({
			originalMethod,
			descriptor
		});
		markBugTrackCronMethod(wrappedMethod);
		return descriptor;
	};
};
function resolveMonitorConfig(monitorSlug, monitorConfig, candidates) {
	if (monitorConfig?.schedule) return monitorConfig;
	const { fromCronDecorator = true, ...monitorSettings } = monitorConfig || {};
	const cronConfig = fromCronDecorator ? getMonitorConfigFromNestCron(candidates) : void 0;
	if (!cronConfig) {
		const { isolateTrace: _isolateTrace, ...unsentSettings } = monitorSettings;
		if (DEBUG_BUILD && Object.keys(unsentSettings).length) {
			const reason = fromCronDecorator ? "no schedule could be taken from @Cron()" : "fromCronDecorator is false and no schedule was passed";
			debug.warn(`[BugTrackCron] The monitor settings for "${monitorSlug}" are not sent, because ${reason}. A monitor config needs a schedule.`);
		}
		return;
	}
	return {
		...monitorSettings,
		...cronConfig
	};
}
const SCHEDULE_CRON_OPTIONS = "SCHEDULE_CRON_OPTIONS";
function getMonitorConfigFromNestCron(candidates) {
	const R = Reflect;
	if (typeof R.getMetadata !== "function") return;
	for (const candidate of candidates) {
		if (typeof candidate !== "function") continue;
		const cronOptions = R.getMetadata(SCHEDULE_CRON_OPTIONS, candidate);
		if (cronOptions && typeof cronOptions === "object") return nestCronOptionsToMonitorConfig(cronOptions, getNestScheduleVersion(cronOptions));
	}
}
/**
* Converts the options `@Cron()` stores as metadata into a BugTrack monitor config.
* Returns `undefined` for schedules BugTrack can't represent.
*/
function nestCronOptionsToMonitorConfig(cronOptions, scheduleVersion) {
	const { cronTime, timeZone, utcOffset } = cronOptions;
	if (typeof cronTime !== "string" || utcOffset != null) return;
	const fields = cronTime.trim().split(/\s+/);
	const month = fields.length >= 5 ? fields[fields.length - 2] : "";
	if (!(parseInt(scheduleVersion ?? "", 10) >= 4) && /\d/.test(month.replace(/\/\d+/g, ""))) return;
	return _INTERNAL_cronExpressionToMonitorConfig(cronTime, timeZone, "cron");
}
/**
* A decorator usable to wrap arbitrary functions with spans.
*/
function BugTrackTraced(op = "function") {
	return function(_target, propertyKey, descriptor) {
		const originalMethod = descriptor.value;
		descriptor.value = function(...args) {
			return startSpan$1({
				op,
				name: propertyKey,
				attributes: {
					[BUGTRACK_ORIGIN]: "auto.function.nestjs.bugtrack_traced",
					[BUGTRACK_OP]: op,
					[CODE_FUNCTION_NAME]: propertyKey
				}
			}, () => {
				return originalMethod.apply(this, args);
			});
		};
		copyFunctionNameAndMetadata({
			originalMethod,
			descriptor
		});
		return descriptor;
	};
}
/**
* A decorator to wrap user-defined exception filters and add BugTrack error reporting.
*/
function BugTrackExceptionCaptured() {
	return function(target, propertyKey, descriptor) {
		const originalCatch = descriptor.value;
		descriptor.value = function(exception, host, ...args) {
			if (isExpectedError(exception)) return originalCatch.apply(this, [
				exception,
				host,
				...args
			]);
			captureException(exception, { mechanism: {
				handled: false,
				type: "auto.function.nestjs.exception_captured"
			} });
			return originalCatch.apply(this, [
				exception,
				host,
				...args
			]);
		};
		copyFunctionNameAndMetadata({
			originalMethod: originalCatch,
			descriptor
		});
		markCatchReportsExceptions(descriptor.value);
		return descriptor;
	};
}
/**
* Copies the function name, Reflect metadata, and own properties (including symbol keys) from the original
* method to the decorated method, so decorators below this one keep working.
*
* @param {Function} params.originalMethod - The original method being decorated
* @param {PropertyDescriptor} params.descriptor - The property descriptor containing the decorated method
*/
function copyFunctionNameAndMetadata({ originalMethod, descriptor }) {
	Object.defineProperty(descriptor.value, "name", {
		value: originalMethod.name,
		configurable: true,
		enumerable: true,
		writable: true
	});
	copyDecoratorState(originalMethod, descriptor.value);
}
export { BugTrackCron, BugTrackExceptionCaptured, BugTrackTraced, nestCronOptionsToMonitorConfig };

//# sourceMappingURL=decorators.js.map