let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/common/utils/getNormalizedRequestFromAttributes.ts
/**
* Builds a partial `normalizedRequest` from OTel HTTP span attributes.
* Only method, URL, and query string can be derived — headers are not available as span attributes.
*/
function getNormalizedRequestFromAttributes(attributes) {
	const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] || attributes[_bugtrack_conventions_attributes.HTTP_METHOD];
	const url = attributes[_bugtrack_conventions_attributes.URL_FULL] || attributes[_bugtrack_conventions_attributes.URL_PATH] || attributes[_bugtrack_conventions_attributes.HTTP_TARGET];
	if (typeof method !== "string" && typeof url !== "string") return;
	const normalizedRequest = {};
	if (typeof method === "string") normalizedRequest.method = method;
	if (typeof url === "string") {
		normalizedRequest.url = url;
		const queryFromAttribute = attributes[_bugtrack_conventions_attributes.URL_QUERY];
		if (typeof queryFromAttribute === "string") normalizedRequest.query_string = queryFromAttribute;
		else {
			const queryIndex = url.indexOf("?");
			if (queryIndex !== -1) normalizedRequest.query_string = url.slice(queryIndex + 1);
		}
	}
	return normalizedRequest;
}
exports.getNormalizedRequestFromAttributes = getNormalizedRequestFromAttributes;

//# sourceMappingURL=getNormalizedRequestFromAttributes.js.map