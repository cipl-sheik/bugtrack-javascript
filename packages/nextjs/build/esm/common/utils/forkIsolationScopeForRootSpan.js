import { context } from "@opentelemetry/api";
import { getCapturedScopesOnSpan, getCurrentScope, getIsolationScope, getRootSpan, setCapturedScopesOnSpan } from "@bugtrack/core";
import { getScopesFromContext } from "@bugtrack/opentelemetry";
import { ATTR_NEXT_SPAN_TYPE } from "../nextSpanAttributes.js";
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
	const spanType = spanAttributes?.[ATTR_NEXT_SPAN_TYPE];
	if (typeof spanType !== "string" || !REQUEST_ROOT_SPAN_TYPES.has(spanType)) return;
	if (span !== getRootSpan(span)) return;
	const scopes = getCapturedScopesOnSpan(span);
	const isolationScope = (scopes.isolationScope || getIsolationScope()).clone();
	const scope = scopes.scope || getCurrentScope();
	const currentScopesPointer = getScopesFromContext(context.active());
	if (currentScopesPointer) currentScopesPointer.isolationScope = isolationScope;
	setCapturedScopesOnSpan(span, scope, isolationScope);
}
export { REQUEST_ROOT_SPAN_TYPES, maybeForkIsolationScopeForRootSpan };

//# sourceMappingURL=forkIsolationScopeForRootSpan.js.map