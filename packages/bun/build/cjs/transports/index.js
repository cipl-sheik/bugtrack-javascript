let _bugtrack_core = require("@bugtrack/core");
// src/transports/index.ts
/**
* Creates a Transport that uses the Fetch API to send events to BugTrack.
*/
function makeFetchTransport(options) {
	function makeRequest(request) {
		const requestOptions = {
			body: request.body,
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...options.headers
			}
		};
		try {
			return (0, _bugtrack_core.suppressTracing)(() => {
				return fetch(request.url || options.url, requestOptions).then((response) => {
					return {
						statusCode: response.status,
						headers: {
							"x-bugtrack-rate-limits": response.headers.get("X-BugTrack-Rate-Limits"),
							"retry-after": response.headers.get("Retry-After")
						}
					};
				});
			});
		} catch (e) {
			return Promise.reject(e);
		}
	}
	return (0, _bugtrack_core.createTransport)(options, makeRequest);
}
exports.makeFetchTransport = makeFetchTransport;

//# sourceMappingURL=index.js.map