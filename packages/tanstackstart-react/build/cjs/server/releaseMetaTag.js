let _bugtrack_core_server = require("@bugtrack/core/server");
// src/server/releaseMetaTag.ts
const HEAD_CLOSING_TAG = new TextEncoder().encode("</head>");
const MAX_BYTES_BEFORE_HEAD_END = 1048576;
/**
* Writes the release at the end of the `<head>` of each page the server entry renders, where the client SDK reads it.
* The `bugtrackTanstackStart` Vite plugin wraps the server entry with this when it builds the app.
*
* @internal Only the code the Vite plugin generates calls this, so its parameters can change at any time.
*/
function addReleaseMetaTag(serverEntry, release) {
	if (typeof serverEntry?.fetch !== "function") return serverEntry;
	const metaTag = new TextEncoder().encode((0, _bugtrack_core_server._INTERNAL_getReleaseMetaTag)(release));
	return {
		...serverEntry,
		async fetch(...args) {
			return injectMetaTag(await serverEntry.fetch(...args), metaTag);
		}
	};
}
function injectMetaTag(response, metaTag) {
	if (!response.body || !response.headers.get("content-type")?.startsWith("text/html") || response.headers.has("content-encoding")) return response;
	let pending = /* @__PURE__ */ new Uint8Array(0);
	let searchedBytes = 0;
	const body = response.body.pipeThrough(new TransformStream({
		transform(chunk, controller) {
			if (!pending) {
				controller.enqueue(chunk);
				return;
			}
			const buffered = concat(pending, chunk);
			const headEnd = indexOfHeadClosingTag(buffered);
			if (headEnd !== -1) {
				controller.enqueue(buffered.subarray(0, headEnd));
				controller.enqueue(metaTag);
				controller.enqueue(buffered.subarray(headEnd));
				pending = void 0;
				return;
			}
			searchedBytes += chunk.length;
			if (searchedBytes > MAX_BYTES_BEFORE_HEAD_END) {
				controller.enqueue(buffered);
				pending = void 0;
				return;
			}
			const heldBack = partialHeadClosingTagLength(buffered);
			if (heldBack < buffered.length) controller.enqueue(buffered.subarray(0, buffered.length - heldBack));
			pending = buffered.slice(buffered.length - heldBack);
		},
		flush(controller) {
			if (pending?.length) controller.enqueue(pending);
		}
	}));
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	return new Response(body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
function indexOfHeadClosingTag(bytes) {
	for (let start = 0; start + HEAD_CLOSING_TAG.length <= bytes.length; start++) if (matchesHeadClosingTag(bytes, start, HEAD_CLOSING_TAG.length)) return start;
	return -1;
}
function partialHeadClosingTagLength(bytes) {
	for (let length = Math.min(HEAD_CLOSING_TAG.length - 1, bytes.length); length > 0; length--) if (matchesHeadClosingTag(bytes, bytes.length - length, length)) return length;
	return 0;
}
function matchesHeadClosingTag(bytes, start, length) {
	for (let i = 0; i < length; i++) if (toLowerCase(bytes[start + i]) !== HEAD_CLOSING_TAG[i]) return false;
	return true;
}
function toLowerCase(byte) {
	return byte >= 65 && byte <= 90 ? byte + 32 : byte;
}
function concat(a, b) {
	if (!a.length) return b;
	const result = new Uint8Array(a.length + b.length);
	result.set(a);
	result.set(b, a.length);
	return result;
}
exports.addReleaseMetaTag = addReleaseMetaTag;

//# sourceMappingURL=releaseMetaTag.js.map