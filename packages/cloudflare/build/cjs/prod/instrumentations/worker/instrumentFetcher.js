let _bugtrack_core = require("@bugtrack/core");
// src/instrumentations/worker/instrumentFetcher.ts
/**
* Wraps a fetch-like function to create a span and propagate trace headers
* (`bugtrack-trace` and `baggage`) on the outgoing request.
*
* Useful for instrumenting Cloudflare bindings that expose a `fetch` method
* (e.g. Durable Object stubs, Service bindings).
*/
function instrumentFetcher(fetchFn) {
	return function(originalInput, originalInit) {
		const initIsRequest = originalInit instanceof Request;
		const input = initIsRequest ? new Request(originalInput, originalInit) : originalInput;
		const init = initIsRequest ? void 0 : originalInit;
		const headers = (0, _bugtrack_core._INTERNAL_getTracingHeadersForFetchRequest)(input, { headers: init?.headers });
		if (input instanceof Request && init === void 0) {
			if (!headers) return fetchFn(input);
			return fetchFn(new Request(input, { headers }));
		}
		return fetchFn(input, {
			...init,
			...headers ? { headers } : {}
		});
	};
}
exports.instrumentFetcher = instrumentFetcher;

//# sourceMappingURL=instrumentFetcher.js.map