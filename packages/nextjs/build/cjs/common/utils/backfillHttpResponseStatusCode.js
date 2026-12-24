let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/common/utils/backfillHttpResponseStatusCode.ts
/**
* Next.js' OTel instrumentation only sets the deprecated `http.status_code` attribute on its request
* root spans. Backfill the modern `http.response.status_code` from it so downstream consumers that
* rely on the current convention still see the status code.
*/
function backfillHttpResponseStatusCode(attributes) {
	const legacyHttpStatusCode = attributes[_bugtrack_conventions_attributes.HTTP_STATUS_CODE];
	if (attributes[_bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_CODE] === void 0 && legacyHttpStatusCode !== void 0) attributes[_bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_CODE] = legacyHttpStatusCode;
}
exports.backfillHttpResponseStatusCode = backfillHttpResponseStatusCode;

//# sourceMappingURL=backfillHttpResponseStatusCode.js.map