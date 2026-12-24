import { consoleSandbox, defineIntegration } from "@bugtrack/core";
// src/SpanStreaming.ts
/**
* This is a shim for the SpanStreaming integration.
* It is needed in order for the CDN bundles to continue working when users add/remove span streaming
* from it, without changing their config. This is necessary for the loader mechanism.
*/
const spanStreamingIntegrationShim = defineIntegration(() => {
	consoleSandbox(() => {
		console.warn("You are using spanStreamingIntegration() even though this bundle does not include tracing.");
	});
	return { name: "SpanStreaming" };
});
export { spanStreamingIntegrationShim };

//# sourceMappingURL=SpanStreaming.js.map