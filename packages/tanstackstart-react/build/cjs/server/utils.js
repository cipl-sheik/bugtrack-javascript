let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/server/utils.ts
/**
* Returns span options for TanStack Start middleware spans.
*/
function getMiddlewareSpanOptions(name) {
	return {
		name,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.middleware.tanstackstart",
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.MIDDLEWARE
		}
	};
}
exports.getMiddlewareSpanOptions = getMiddlewareSpanOptions;

//# sourceMappingURL=utils.js.map