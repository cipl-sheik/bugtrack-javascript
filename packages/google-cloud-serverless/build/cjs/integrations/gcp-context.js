let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
// src/integrations/gcp-context.ts
const GCP_CONTEXT_ATTRIBUTE_MAP = {
	type: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TYPE,
	source: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_SOURCE,
	id: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_ID,
	specversion: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_SPECVERSION,
	time: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TIME,
	eventId: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_EVENT_ID,
	timestamp: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_TIMESTAMP,
	eventType: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_EVENT_TYPE,
	resource: _bugtrack_conventions_attributes.GCP_FUNCTION_CONTEXT_RESOURCE
};
const _gcpContextIntegration = (() => {
	return {
		name: "GcpContext",
		processSegmentSpan(span) {
			const gcpContext = (0, _bugtrack_core.getCurrentScope)().getScopeData().contexts["gcp.function.context"];
			if (!gcpContext) return;
			const attrs = {};
			for (const [field, attrName] of Object.entries(GCP_CONTEXT_ATTRIBUTE_MAP)) {
				const value = gcpContext[field];
				if (typeof value === "string" || typeof value === "number") attrs[attrName] = value;
			}
			(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, attrs);
		}
	};
});
const gcpContextIntegration = (0, _bugtrack_core.defineIntegration)(_gcpContextIntegration);
exports.gcpContextIntegration = gcpContextIntegration;

//# sourceMappingURL=gcp-context.js.map