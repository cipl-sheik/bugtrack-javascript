let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_headTagInjector = require("./headTagInjector.js");
// src/server/clientRelease.ts
/**
* Wraps the server build's document request handler, so every HTML document it renders carries the release in a
* meta tag. The Vite plugin calls this from the server build, after it turned off the bundler plugin's release
* injection, so the release stays out of the content-hashed client chunks.
*
* Any `handleRequest` gets the tag, including the default one and one that does not use the SDK's helpers. SPA mode
* and prerendering render their HTML through the same handler at build time.
*/
function injectClientRelease(entry, release) {
	const handleRequest = entry?.module?.default;
	if (!entry || typeof handleRequest !== "function") {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("[BugTrack] Could not find the request handler in the React Router server build, so browser events will not have a release. Pass `release` to `BugTrack.init` in `entry.client`.");
		});
		return;
	}
	const tag = (0, _bugtrack_core_server._INTERNAL_getReleaseMetaTag)(release);
	async function bugtrackHandleRequestWithRelease(...args) {
		return addTagToDocument(await handleRequest.apply(this, args), tag);
	}
	entry.module = {
		...entry.module,
		default: bugtrackHandleRequestWithRelease
	};
}
function addTagToDocument(response, tag) {
	if (!(response instanceof Response) || !response.body || response.headers.has("content-encoding")) return response;
	const contentType = response.headers.get("content-type");
	if (contentType && !contentType.includes("text/html")) return response;
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	return new Response(require_headTagInjector.injectIntoHead(response.body, tag), {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
exports.injectClientRelease = injectClientRelease;

//# sourceMappingURL=clientRelease.js.map