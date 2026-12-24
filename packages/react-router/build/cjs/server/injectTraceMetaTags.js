let _bugtrack_core = require("@bugtrack/core");
const require_headTagInjector = require("./headTagInjector.js");
const require_serverBuild = require("./serverBuild.js");
// src/server/injectTraceMetaTags.ts
/**
* Injects BugTrack trace meta tags into the HTML response by transforming the ReadableStream.
* This enables distributed tracing by adding trace context to the HTML document head.
* @param body - ReadableStream containing the HTML response body to modify
* @returns A new ReadableStream with BugTrack trace meta tags injected into the head section
*/
function injectTraceMetaTags(body) {
	if (require_serverBuild.isPrerenderRequest()) return body;
	const traceMetaTags = (0, _bugtrack_core.getTraceMetaTags)();
	return require_headTagInjector.injectIntoHead(body, traceMetaTags);
}
exports.injectTraceMetaTags = injectTraceMetaTags;

//# sourceMappingURL=injectTraceMetaTags.js.map