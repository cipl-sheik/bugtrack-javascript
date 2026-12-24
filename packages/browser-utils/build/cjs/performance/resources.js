let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_isBotUserAgent = require("../isBotUserAgent.js");
const require_entries = require("./entries.js");
// src/performance/resources.ts
const INTEGRATION_NAME = "Resources";
const _resourcesIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (require_isBotUserAgent.isBotUserAgent()) return;
			client.on("beforeIdleSpanEnd", (span) => {
				const op = (0, _bugtrack_core.spanToJSON)(span).attributes?.[_bugtrack_conventions_attributes.BUGTRACK_OP];
				if (op !== _bugtrack_conventions_op.PAGELOAD && op !== _bugtrack_conventions_op.NAVIGATION) return;
				require_entries.addResourceSpans(span, {
					ignoreResourceSpans: options.ignoreResourceSpans,
					spanStreamingEnabled: (0, _bugtrack_core.hasSpanStreamingEnabled)(client)
				});
			});
		}
	};
});
/**
* Adds `resource.*` spans for the scripts, stylesheets, images and other resources loaded during a
* pageload or navigation.
*/
const resourcesIntegration = (0, _bugtrack_core.defineIntegration)(_resourcesIntegration);
exports.resourcesIntegration = resourcesIntegration;

//# sourceMappingURL=resources.js.map