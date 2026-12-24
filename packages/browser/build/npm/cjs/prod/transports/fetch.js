let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
// src/transports/fetch.ts
const DEFAULT_BROWSER_TRANSPORT_BUFFER_SIZE = 40;
/**
* Creates a Transport that uses the Fetch API to send events to BugTrack.
*/
function makeFetchTransport(options, nativeFetch = (0, _bugtrack_browser_utils.getNativeImplementation)("fetch")) {
	let pendingBodySize = 0;
	let pendingCount = 0;
	async function makeRequest(request) {
		const requestSize = request.body.length;
		pendingBodySize += requestSize;
		pendingCount++;
		const requestOptions = {
			body: request.body,
			method: "POST",
			referrerPolicy: "strict-origin",
			headers: {
				"Content-Type": "application/json",
				...options.headers
			},
			keepalive: pendingBodySize <= 6e4 && pendingCount < 15,
			...options.fetchOptions
		};
		try {
			const response = await nativeFetch(request.url || options.url, requestOptions);
			return {
				statusCode: response.status,
				headers: {
					"x-bugtrack-rate-limits": response.headers.get("X-BugTrack-Rate-Limits"),
					"retry-after": response.headers.get("Retry-After")
				}
			};
		} catch (e) {
			(0, _bugtrack_browser_utils.clearCachedImplementation)("fetch");
			throw e;
		} finally {
			pendingBodySize -= requestSize;
			pendingCount--;
		}
	}
	return (0, _bugtrack_core.createTransport)(options, makeRequest, (0, _bugtrack_core.makePromiseBuffer)(options.bufferSize || DEFAULT_BROWSER_TRANSPORT_BUFFER_SIZE));
}
exports.makeFetchTransport = makeFetchTransport;

//# sourceMappingURL=fetch.js.map