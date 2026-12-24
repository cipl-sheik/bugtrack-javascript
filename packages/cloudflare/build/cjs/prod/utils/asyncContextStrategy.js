let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
// src/utils/asyncContextStrategy.ts
/**
* Installs the AsyncLocalStorage strategy unless an OpenTelemetry strategy is installed. Both use the same storage,
* so a switch during a request breaks it (#24603).
*/
function setAsyncLocalStorageAsyncContextStrategyForWorker() {
	if (!(0, _bugtrack_core.getAsyncContextStrategy)((0, _bugtrack_core.getMainCarrier)()).withActiveSpan) (0, _bugtrack_server_utils_no_diagnostic_channels.setAsyncLocalStorageAsyncContextStrategy)();
}
exports.setAsyncLocalStorageAsyncContextStrategyForWorker = setAsyncLocalStorageAsyncContextStrategyForWorker;

//# sourceMappingURL=asyncContextStrategy.js.map