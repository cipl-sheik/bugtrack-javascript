import { getAsyncContextStrategy, getMainCarrier } from "@bugtrack/core";
import { setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/server-utils/no-diagnostic-channels";
// src/utils/asyncContextStrategy.ts
/**
* Installs the AsyncLocalStorage strategy unless an OpenTelemetry strategy is installed. Both use the same storage,
* so a switch during a request breaks it (#24603).
*/
function setAsyncLocalStorageAsyncContextStrategyForWorker() {
	if (!getAsyncContextStrategy(getMainCarrier()).withActiveSpan) setAsyncLocalStorageAsyncContextStrategy();
}
export { setAsyncLocalStorageAsyncContextStrategyForWorker };

//# sourceMappingURL=asyncContextStrategy.js.map