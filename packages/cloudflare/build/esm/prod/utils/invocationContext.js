import { debug, getDefaultIsolationScope, getIsolationScope } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
import { getOriginalWaitUntil } from "../flush.js";
// src/utils/invocationContext.ts
const INVOCATION_STATE = Symbol("bugtrackInvocationState");
/**
* Returns the invocation's original (un-instrumented) `waitUntil`, bound to its context,
* resolving it on first use and caching it on the state. Reading `ctx.waitUntil` on a
* native `ExecutionContext`/`DurableObjectState` goes through the runtime's property
* getter every time; one read per invocation is enough.
*/
function getInvocationWaitUntil(state) {
	if (state.waitUntil === void 0) {
		const ctx = state.ctx;
		let resolved = null;
		try {
			const original = ctx && getOriginalWaitUntil(ctx);
			resolved = original ? original.bind(ctx) : null;
		} catch {}
		state.waitUntil = resolved;
	}
	return state.waitUntil ?? void 0;
}
/**
* Attaches invocation state to a forked isolation scope. Only meaningful on a scope
* that outlives nothing but this invocation — never attach to the default isolation
* scope, which is shared by every invocation in the isolate.
*/
function setInvocationState(scope, state) {
	if (scope === getDefaultIsolationScope()) {
		DEBUG_BUILD && debug.warn("[BugTrack] Cannot track this invocation. Telemetry captured after the invocation ends may not be delivered.");
		return;
	}
	scope.refs[INVOCATION_STATE] = state;
}
/**
* Returns the state of the invocation that owns the current async context, or
* `undefined` outside any instrumented invocation (the default isolation scope is
* shared, so state read from it could not be attributed to one invocation — and it
* is never attached there in the first place).
*/
function getInvocationState() {
	const isolationScope = getIsolationScope();
	if (isolationScope === getDefaultIsolationScope()) return;
	return isolationScope.refs[INVOCATION_STATE];
}
export { getInvocationState, getInvocationWaitUntil, setInvocationState };

//# sourceMappingURL=invocationContext.js.map