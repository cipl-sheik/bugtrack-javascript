// src/integrations/fetch.ts
/**
* Traces outgoing `fetch` requests, records breadcrumbs for them, and attaches trace propagation headers.
*/
const fetchIntegration = (0, require("@bugtrack/core").createFetchIntegration)({
	name: "Fetch",
	spanOrigin: "auto.http.fetch"
});
exports.fetchIntegration = fetchIntegration;

//# sourceMappingURL=fetch.js.map