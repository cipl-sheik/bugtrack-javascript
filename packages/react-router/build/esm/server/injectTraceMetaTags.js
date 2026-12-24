import { getTraceMetaTags } from "@bugtrack/core";
import { injectIntoHead } from "./headTagInjector.js";
import { isPrerenderRequest } from "./serverBuild.js";
// src/server/injectTraceMetaTags.ts
/**
* Injects BugTrack trace meta tags into the HTML response by transforming the ReadableStream.
* This enables distributed tracing by adding trace context to the HTML document head.
* @param body - ReadableStream containing the HTML response body to modify
* @returns A new ReadableStream with BugTrack trace meta tags injected into the head section
*/
function injectTraceMetaTags(body) {
	if (isPrerenderRequest()) return body;
	const traceMetaTags = getTraceMetaTags();
	return injectIntoHead(body, traceMetaTags);
}
export { injectTraceMetaTags };

//# sourceMappingURL=injectTraceMetaTags.js.map