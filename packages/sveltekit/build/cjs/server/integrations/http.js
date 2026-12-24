let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
// src/server/integrations/http.ts
const _httpIntegration = ((options = {}) => {
	return (0, _bugtrack_node.httpIntegration)({
		disableIncomingRequestSpans: true,
		...options
	});
});
/**
* Traces outgoing HTTP requests and records breadcrumbs for them.
*/
const httpIntegration = (0, _bugtrack_core.defineIntegration)(_httpIntegration);
exports.httpIntegration = httpIntegration;

//# sourceMappingURL=http.js.map