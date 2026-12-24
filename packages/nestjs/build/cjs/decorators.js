const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_debug_build = require("./debug-build.js");
const require_helpers = require("./helpers.js");
const require_helpers$1 = require("./integrations/helpers.js");
_bugtrack_node = require_runtime.__toESM(_bugtrack_node);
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
			const runWithMonitor = () => _bugtrack_node.withMonitor(monitorSlug, () => {
				return originalMethod.apply(this, args);
			}, resolvedMonitorConfig);
			return isolateTraceWithoutConfig ? _bugtrack_node.startNewTrace(runWithMonitor) : runWithMonitor();
		};
		descriptor.value = wrappedMethod;
		copyFunctionNameAndMetadata({
			originalMethod,
			descriptor
		});
		require_helpers$1.markBugTrackCronMethod(wrappedMethod);
		return descriptor;
	};
};
function resolveMonitorConfig(monitorSlug, monitorConfig, candidates) {
	if (monitorConfig?.schedule) return monitorConfig;
	const { fromCronDecorator = true, ...monitorSettings } = monitorConfig || {};
	const cronConfig = fromCronDecorator ? getMonitorConfigFromNestCron(candidates) : void 0;
	if (!cronConfig) {
		const { isolateTrace: _isolateTrace, ...unsentSettings } = monitorSettings;
		if (require_debug_build.DEBUG_BUILD && Object.keys(unsentSettings).length) {
			const reason = fromCronDecorator ? "no schedule could be taken from @Cron()" : "fromCronDecorator is false and no schedule was passed";
			_bugtrack_core.debug.warn(`[BugTrackCron] The monitor settings for "${monitorSlug}" are not sent, because ${reason}. A monitor config needs a schedule.`);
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
		if (cronOptions && typeof cronOptions === "object") return nestCronOptionsToMonitorConfig(cronOptions, require_helpers$1.getNestScheduleVersion(cronOptions));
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
	return (0, _bugtrack_server_utils._INTERNAL_cronExpressionToMonitorConfig)(cronTime, timeZone, "cron");
}
/**
* A decorator usable to wrap arbitrary functions with spans.
*/
function BugTrackTraced(op = "function") {
	return function(_target, propertyKey, descriptor) {
		const originalMethod = descriptor.value;
		descriptor.value = function(...args) {
			return (0, _bugtrack_node.startSpan)({
				op,
				name: propertyKey,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.nestjs.bugtrack_traced",
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: op,
					[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: propertyKey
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
			if (require_helpers.isExpectedError(exception)) return originalCatch.apply(this, [
				exception,
				host,
				...args
			]);
			(0, _bugtrack_core.captureException)(exception, { mechanism: {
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
		require_helpers.markCatchReportsExceptions(descriptor.value);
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
	require_helpers$1.copyDecoratorState(originalMethod, descriptor.value);
}
exports.BugTrackCron = BugTrackCron;
exports.BugTrackExceptionCaptured = BugTrackExceptionCaptured;
exports.BugTrackTraced = BugTrackTraced;
exports.nestCronOptionsToMonitorConfig = nestCronOptionsToMonitorConfig;

//# sourceMappingURL=decorators.js.map