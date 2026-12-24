let _bugtrack_core = require("@bugtrack/core");
// src/common/utils/addHeadersAsAttributes.ts
/**
* Extracts HTTP request headers as span attributes and optionally applies them to a span.
*/
function addHeadersAsAttributes(headers, span) {
	if (!headers) return {};
	const client = (0, _bugtrack_core.getClient)();
	if (!client || client.getDataCollectionOptions().httpHeaders.request === false) return {};
	const headersDict = headers instanceof Headers || typeof headers === "object" && "get" in headers ? (0, _bugtrack_core.winterCGHeadersToDict)(headers) : headers;
	const headerAttributes = (0, _bugtrack_core.httpHeadersToSpanAttributes)(headersDict, client.getDataCollectionOptions());
	if (span) span.setAttributes(headerAttributes);
	return headerAttributes;
}
exports.addHeadersAsAttributes = addHeadersAsAttributes;

//# sourceMappingURL=addHeadersAsAttributes.js.map