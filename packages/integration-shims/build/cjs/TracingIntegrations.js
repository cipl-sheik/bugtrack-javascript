let _bugtrack_core = require("@bugtrack/core");
// src/TracingIntegrations.ts
/**
* Creates a shim for one of the integrations that make up `browserTracingIntegration`.
* It is needed in order for the CDN bundles to continue working when users add/remove tracing
* from it, without changing their config. This is necessary for the loader mechanism.
*/
function makeTracingIntegrationShim(name, functionName) {
	return (0, _bugtrack_core.defineIntegration)((_options) => {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.warn(`You are using ${functionName}() even though this bundle does not include tracing.`);
		});
		return { name };
	});
}
/**
* This is a shim for the `browserTracingCoreIntegration`.
*/
const browserTracingCoreIntegrationShim = makeTracingIntegrationShim("BrowserTracing", "browserTracingCoreIntegration");
/**
* This is a shim for the `longTasksIntegration`.
*/
const longTasksIntegrationShim = makeTracingIntegrationShim("LongTasks", "longTasksIntegration");
/**
* This is a shim for the `resourcesIntegration`.
*/
const resourcesIntegrationShim = makeTracingIntegrationShim("Resources", "resourcesIntegration");
/**
* This is a shim for the `fetchTracingIntegration`.
*/
const fetchTracingIntegrationShim = makeTracingIntegrationShim("FetchTracing", "fetchTracingIntegration");
/**
* This is a shim for the `xhrTracingIntegration`.
*/
const xhrTracingIntegrationShim = makeTracingIntegrationShim("XhrTracing", "xhrTracingIntegration");
/**
* This is a shim for the `linkedTracesIntegration`.
*/
const linkedTracesIntegrationShim = makeTracingIntegrationShim("LinkedTraces", "linkedTracesIntegration");
exports.browserTracingCoreIntegrationShim = browserTracingCoreIntegrationShim;
exports.fetchTracingIntegrationShim = fetchTracingIntegrationShim;
exports.linkedTracesIntegrationShim = linkedTracesIntegrationShim;
exports.longTasksIntegrationShim = longTasksIntegrationShim;
exports.resourcesIntegrationShim = resourcesIntegrationShim;
exports.xhrTracingIntegrationShim = xhrTracingIntegrationShim;

//# sourceMappingURL=TracingIntegrations.js.map