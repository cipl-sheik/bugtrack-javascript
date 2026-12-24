let _bugtrack_core = require("@bugtrack/core");
const require_isBotUserAgent = require("../isBotUserAgent.js");
const require_entries = require("./entries.js");
// src/performance/longTasks.ts
const INTEGRATION_NAME = "LongTasks";
const _longTasksIntegration = ((options = {}) => {
	const { enableLongTask = true, enableLongAnimationFrame = true } = options;
	return {
		name: INTEGRATION_NAME,
		setup() {
			if (require_isBotUserAgent.isBotUserAgent()) return;
			if (enableLongAnimationFrame && _bugtrack_core.GLOBAL_OBJ.PerformanceObserver && PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) require_entries.startTrackingLongAnimationFrames();
			else if (enableLongTask) require_entries.startTrackingLongTasks();
		}
	};
});
/**
* Captures long animation frames, or long tasks where those are not supported, as spans on the active span.
*/
const longTasksIntegration = (0, _bugtrack_core.defineIntegration)(_longTasksIntegration);
exports.longTasksIntegration = longTasksIntegration;

//# sourceMappingURL=longTasks.js.map