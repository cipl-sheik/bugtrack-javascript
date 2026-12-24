let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_node = require("@bugtrack/node");
const require_utils = require("./utils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
// src/server/withServerActionInstrumentation.ts
/**
* Wraps a server action (functions that use the 'use server' directive)
* function body with BugTrack Error and Performance instrumentation.
*/
async function withServerActionInstrumentation(serverActionName, callback) {
	const activeSpan = (0, _bugtrack_node.getActiveSpan)();
	if (activeSpan) {
		const spanData = (0, _bugtrack_node.spanToJSON)((0, _bugtrack_node.getRootSpan)(activeSpan)).attributes;
		const requestPath = spanData?.[_bugtrack_conventions_attributes.URL_PATH] ?? spanData?.[_bugtrack_conventions_attributes.HTTP_TARGET];
		if (spanData && !spanData[_bugtrack_conventions_attributes.HTTP_ROUTE] && requestPath === "/_server") (0, _bugtrack_server_utils.setHttpServerSpanRouteAttribute)(serverActionName);
	}
	try {
		return await (0, _bugtrack_node.startSpan)({
			name: serverActionName,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
				[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: serverActionName,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.solidstart",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "component"
			}
		}, async (span) => {
			return await (0, _bugtrack_core.handleCallbackErrors)(callback, (error) => {
				if (!require_utils.isRedirect(error)) {
					span.setStatus({
						code: _bugtrack_core.SPAN_STATUS_ERROR,
						message: "internal_error"
					});
					(0, _bugtrack_node.captureException)(error, { mechanism: {
						handled: false,
						type: "auto.function.solidstart"
					} });
				}
			});
		});
	} finally {
		await (0, _bugtrack_core_server.flushIfServerless)();
	}
}
exports.withServerActionInstrumentation = withServerActionInstrumentation;

//# sourceMappingURL=withServerActionInstrumentation.js.map