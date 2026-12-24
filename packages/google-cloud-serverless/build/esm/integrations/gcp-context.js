import { GCP_FUNCTION_CONTEXT_EVENT_ID, GCP_FUNCTION_CONTEXT_EVENT_TYPE, GCP_FUNCTION_CONTEXT_ID, GCP_FUNCTION_CONTEXT_RESOURCE, GCP_FUNCTION_CONTEXT_SOURCE, GCP_FUNCTION_CONTEXT_SPECVERSION, GCP_FUNCTION_CONTEXT_TIME, GCP_FUNCTION_CONTEXT_TIMESTAMP, GCP_FUNCTION_CONTEXT_TYPE } from "@bugtrack/conventions/attributes";
import { defineIntegration, getCurrentScope, safeSetSpanJSONAttributes } from "@bugtrack/core";
// src/integrations/gcp-context.ts
const GCP_CONTEXT_ATTRIBUTE_MAP = {
	type: GCP_FUNCTION_CONTEXT_TYPE,
	source: GCP_FUNCTION_CONTEXT_SOURCE,
	id: GCP_FUNCTION_CONTEXT_ID,
	specversion: GCP_FUNCTION_CONTEXT_SPECVERSION,
	time: GCP_FUNCTION_CONTEXT_TIME,
	eventId: GCP_FUNCTION_CONTEXT_EVENT_ID,
	timestamp: GCP_FUNCTION_CONTEXT_TIMESTAMP,
	eventType: GCP_FUNCTION_CONTEXT_EVENT_TYPE,
	resource: GCP_FUNCTION_CONTEXT_RESOURCE
};
const _gcpContextIntegration = (() => {
	return {
		name: "GcpContext",
		processSegmentSpan(span) {
			const gcpContext = getCurrentScope().getScopeData().contexts["gcp.function.context"];
			if (!gcpContext) return;
			const attrs = {};
			for (const [field, attrName] of Object.entries(GCP_CONTEXT_ATTRIBUTE_MAP)) {
				const value = gcpContext[field];
				if (typeof value === "string" || typeof value === "number") attrs[attrName] = value;
			}
			safeSetSpanJSONAttributes(span, attrs);
		}
	};
});
const gcpContextIntegration = defineIntegration(_gcpContextIntegration);
export { gcpContextIntegration };

//# sourceMappingURL=gcp-context.js.map