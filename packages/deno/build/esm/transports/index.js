import { consoleSandbox, createTransport, debug, suppressTracing } from "@bugtrack/core";
// src/transports/index.ts
/**
* Creates a Transport that uses the Fetch API to send events to BugTrack.
*/
function makeFetchTransport(options) {
	const url = new URL(options.url);
	Deno.permissions.query({
		name: "net",
		host: url.host
	}).then(({ state }) => {
		if (state !== "granted") consoleSandbox(() => {
			console.warn(`BugTrack SDK requires 'net' permission to send events.
    Run with '--allow-net=${url.host}' to grant the required permissions.`);
		});
	}).catch(() => {
		debug.warn("Failed to read the \"net\" permission.");
	});
	function makeRequest(request) {
		const requestOptions = {
			body: request.body,
			method: "POST",
			referrerPolicy: "strict-origin",
			headers: {
				"Content-Type": "application/json",
				...options.headers
			}
		};
		try {
			return suppressTracing(() => {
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
	return createTransport(options, makeRequest);
}
export { makeFetchTransport };

//# sourceMappingURL=index.js.map