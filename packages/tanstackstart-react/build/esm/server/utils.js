import { BUGTRACK_OP, BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { MIDDLEWARE } from "@bugtrack/conventions/op";
// src/server/utils.ts
/**
* Returns span options for TanStack Start middleware spans.
*/
function getMiddlewareSpanOptions(name) {
	return {
		name,
		attributes: {
			[BUGTRACK_ORIGIN]: "auto.middleware.tanstackstart",
			[BUGTRACK_OP]: MIDDLEWARE
		}
	};
}
export { getMiddlewareSpanOptions };

//# sourceMappingURL=utils.js.map