let _bugtrack_core = require("@bugtrack/core");
// src/SpanStreaming.ts
/**
* This is a shim for the SpanStreaming integration.
* It is needed in order for the CDN bundles to continue working when users add/remove span streaming
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const spanStreamingIntegrationShim = (0, _bugtrack_core.defineIntegration)(() => {
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("You are using spanStreamingIntegration() even though this bundle does not include tracing.");
	});
	return { name: "SpanStreaming" };
});
exports.spanStreamingIntegrationShim = spanStreamingIntegrationShim;

//# sourceMappingURL=SpanStreaming.js.map