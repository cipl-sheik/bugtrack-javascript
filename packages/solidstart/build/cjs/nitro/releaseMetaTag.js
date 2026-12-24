let _bugtrack_core_server = require("@bugtrack/core/server");
// src/nitro/releaseMetaTag.ts
const HEAD_OPENING_TAG = /<head(?:\s[^>]*)?>/i;
const MAX_BUFFERED_CHARS = 65536;
/**
* Adds the release `<meta>` tag that the browser SDK reads to an HTML page. Bodies that are not HTML, or whose
* `<head>` cannot be found, are returned as they are.
*
* @param contentType The response's content type. A `Response` body brings its own.
*/
function addReleaseMetaTag(body, release, contentType) {
	if (body instanceof Response) return addReleaseMetaTagToResponse(body, release);
	if (!isHtml(contentType)) return body;
	if (typeof body === "string") return injectIntoHtml(body, release) ?? body;
	if (body instanceof ReadableStream) return injectIntoHtmlStream(body, release);
	return body;
}
function addReleaseMetaTagToResponse(response, release) {
	if (!response.body || response.headers.has("content-encoding") || !isHtml(response.headers.get("content-type"))) return response;
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	return new Response(injectIntoHtmlStream(response.body, release), {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
function isHtml(contentType) {
	return !!contentType?.toLowerCase().startsWith("text/html");
}
function injectIntoHtml(html, release) {
	const match = HEAD_OPENING_TAG.exec(html);
	if (!match) return;
	const end = match.index + match[0].length;
	return `${html.slice(0, end)}${(0, _bugtrack_core_server._INTERNAL_getReleaseMetaTag)(release)}${html.slice(end)}`;
}
function injectIntoHtmlStream(body, release) {
	const decoder = new TextDecoder();
	const encoder = new TextEncoder();
	let pending = "";
	const decode = (chunk) => typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
	return body.pipeThrough(new TransformStream({
		transform(chunk, controller) {
			if (pending === void 0) {
				controller.enqueue(encoder.encode(decode(chunk)));
				return;
			}
			pending += decode(chunk);
			const injected = injectIntoHtml(pending, release);
			if (injected !== void 0 || pending.length > MAX_BUFFERED_CHARS) {
				controller.enqueue(encoder.encode(injected ?? pending));
				pending = void 0;
			}
		},
		flush(controller) {
			const rest = (pending ?? "") + decoder.decode();
			if (rest) controller.enqueue(encoder.encode(rest));
		}
	}));
}
exports.addReleaseMetaTag = addReleaseMetaTag;

//# sourceMappingURL=releaseMetaTag.js.map