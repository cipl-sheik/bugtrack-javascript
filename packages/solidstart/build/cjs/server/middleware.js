let _bugtrack_core = require("@bugtrack/core");
// src/server/middleware.ts
function addMetaTagToHead(html) {
	const metaTags = (0, _bugtrack_core.getTraceMetaTags)();
	if (!metaTags) return html;
	const content = `<head>\n${metaTags}\n`;
	return html.replace("<head>", content);
}
/**
* Returns an `onBeforeResponse` solid start middleware handler that adds tracing data as
* <meta> tags to a page on pageload to enable distributed tracing.
*/
function bugtrackBeforeResponseMiddleware() {
	return async function onBeforeResponse(event, response) {
		if (!response.body || response.__bugtrack_wrapped__) return;
		(0, _bugtrack_core.addNonEnumerableProperty)(response, "__bugtrack_wrapped__", true);
		if (!event.response.headers.get("content-type")?.startsWith("text/html")) return;
		const body = response.body;
		const decoder = new TextDecoder();
		response.body = new ReadableStream({ start: async (controller) => {
			for await (const chunk of body) {
				const modifiedHtml = addMetaTagToHead(typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true }));
				controller.enqueue(new TextEncoder().encode(modifiedHtml));
			}
			controller.close();
		} });
	};
}
exports.bugtrackBeforeResponseMiddleware = bugtrackBeforeResponseMiddleware;

//# sourceMappingURL=middleware.js.map