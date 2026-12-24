import { HTTP_RESPONSE_STATUS_CODE, HTTP_STATUS_CODE } from "@bugtrack/conventions/attributes";
// src/common/utils/backfillHttpResponseStatusCode.ts
/**
* Next.js' OTel instrumentation only sets the deprecated `http.status_code` attribute on its request
* root spans. Backfill the modern `http.response.status_code` from it so downstream consumers that
* rely on the current convention still see the status code.
*/
function backfillHttpResponseStatusCode(attributes) {
	const legacyHttpStatusCode = attributes[HTTP_STATUS_CODE];
	if (attributes[HTTP_RESPONSE_STATUS_CODE] === void 0 && legacyHttpStatusCode !== void 0) attributes[HTTP_RESPONSE_STATUS_CODE] = legacyHttpStatusCode;
}
export { backfillHttpResponseStatusCode };

//# sourceMappingURL=backfillHttpResponseStatusCode.js.map