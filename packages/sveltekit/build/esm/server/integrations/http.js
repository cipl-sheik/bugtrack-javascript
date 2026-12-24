import { defineIntegration } from "@bugtrack/core";
import { httpIntegration as httpIntegration$1 } from "@bugtrack/node";
// src/server/integrations/http.ts
const _httpIntegration = ((options = {}) => {
	return httpIntegration$1({
		disableIncomingRequestSpans: true,
		...options
	});
});
/**
* Traces outgoing HTTP requests and records breadcrumbs for them.
*/
const httpIntegration = defineIntegration(_httpIntegration);
export { httpIntegration };

//# sourceMappingURL=http.js.map