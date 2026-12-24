import { createFetchIntegration } from "@bugtrack/core";
// src/integrations/fetch.ts
/**
* Traces outgoing `fetch` requests, records breadcrumbs for them, and attaches trace propagation headers.
*/
const fetchIntegration = createFetchIntegration({
	name: "Fetch",
	spanOrigin: "auto.http.fetch"
});
export { fetchIntegration };

//# sourceMappingURL=fetch.js.map