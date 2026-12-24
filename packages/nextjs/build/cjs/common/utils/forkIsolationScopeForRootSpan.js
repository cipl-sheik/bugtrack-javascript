let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_opentelemetry = require("@bugtrack/opentelemetry");
const require_nextSpanAttributes = require("../nextSpanAttributes.js");
// src/common/utils/forkIsolationScopeForRootSpan.ts
const REQUEST_ROOT_SPAN_TYPES = /* @__PURE__ */ new Set([
	"BaseServer.handleRequest",
	"Middleware.execute",
	"Next.request",
	"AppRouteRouteHandlers.runHandler",
	"Node.runHandler"
]);
/**
* Forks the isolation scope for the root spans Next.js starts per request, so that request-scoped data
* (e.g. `normalizedRequest`, the user, tags) stays isolated per request.
*/
function maybeForkIsolationScopeForRootSpan(span, spanAttributes) {
	const spanType = spanAttributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
	if (typeof spanType !== "string" || !REQUEST_ROOT_SPAN_TYPES.has(spanType)) return;
	if (span !== (0, _bugtrack_core.getRootSpan)(span)) return;
	const scopes = (0, _bugtrack_core.getCapturedScopesOnSpan)(span);
	const isolationScope = (scopes.isolationScope || (0, _bugtrack_core.getIsolationScope)()).clone();
	const scope = scopes.scope || (0, _bugtrack_core.getCurrentScope)();
	const currentScopesPointer = (0, _bugtrack_opentelemetry.getScopesFromContext)(_opentelemetry_api.context.active());
	if (currentScopesPointer) currentScopesPointer.isolationScope = isolationScope;
	(0, _bugtrack_core.setCapturedScopesOnSpan)(span, scope, isolationScope);
}
exports.REQUEST_ROOT_SPAN_TYPES = REQUEST_ROOT_SPAN_TYPES;
exports.maybeForkIsolationScopeForRootSpan = maybeForkIsolationScopeForRootSpan;

//# sourceMappingURL=forkIsolationScopeForRootSpan.js.map