let _bugtrack_core = require("@bugtrack/core");
// src/common/pages-router-instrumentation/wrapApiHandlerWithBugTrackVercelCrons.ts
/**
* Wraps a function with BugTrack crons instrumentation by automatically sending check-ins for the given Vercel crons config.
*/
function wrapApiHandlerWithBugTrackVercelCrons(handler, vercelCronsConfig) {
	return new Proxy(handler, { apply: (originalFunction, thisArg, args) => {
		if (!args?.[0]) return originalFunction.apply(thisArg, args);
		const [req] = args;
		let maybePromiseResult;
		const cronsKey = "nextUrl" in req ? req.nextUrl.pathname : req.url;
		const userAgentHeader = "nextUrl" in req ? req.headers.get("user-agent") : req.headers["user-agent"];
		if (!vercelCronsConfig || !userAgentHeader?.includes("vercel-cron")) return originalFunction.apply(thisArg, args);
		const vercelCron = vercelCronsConfig.find((vercelCron) => vercelCron.path === cronsKey);
		if (!vercelCron?.path || !vercelCron.schedule) return originalFunction.apply(thisArg, args);
		const monitorSlug = vercelCron.path;
		const checkInId = (0, _bugtrack_core.captureCheckIn)({
			monitorSlug,
			status: "in_progress"
		}, {
			maxRuntime: 720,
			schedule: {
				type: "crontab",
				value: vercelCron.schedule
			}
		});
		const startTime = (0, _bugtrack_core._INTERNAL_safeDateNow)() / 1e3;
		const handleErrorCase = () => {
			(0, _bugtrack_core.captureCheckIn)({
				checkInId,
				monitorSlug,
				status: "error",
				duration: (0, _bugtrack_core._INTERNAL_safeDateNow)() / 1e3 - startTime
			});
		};
		try {
			maybePromiseResult = originalFunction.apply(thisArg, args);
		} catch (e) {
			handleErrorCase();
			throw e;
		}
		if ((0, _bugtrack_core.isObjectLike)(maybePromiseResult) && "then" in maybePromiseResult) {
			Promise.resolve(maybePromiseResult).then(() => {
				(0, _bugtrack_core.captureCheckIn)({
					checkInId,
					monitorSlug,
					status: "ok",
					duration: (0, _bugtrack_core._INTERNAL_safeDateNow)() / 1e3 - startTime
				});
			}, () => {
				handleErrorCase();
			});
			return maybePromiseResult;
		} else {
			(0, _bugtrack_core.captureCheckIn)({
				checkInId,
				monitorSlug,
				status: "ok",
				duration: (0, _bugtrack_core._INTERNAL_safeDateNow)() / 1e3 - startTime
			});
			return maybePromiseResult;
		}
	} });
}
exports.wrapApiHandlerWithBugTrackVercelCrons = wrapApiHandlerWithBugTrackVercelCrons;

//# sourceMappingURL=wrapApiHandlerWithBugTrackVercelCrons.js.map