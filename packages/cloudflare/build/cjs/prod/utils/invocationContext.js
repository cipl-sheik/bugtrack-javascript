let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_flush = require("../flush.js");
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
			const original = ctx && require_flush.getOriginalWaitUntil(ctx);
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
	if (scope === (0, _bugtrack_core.getDefaultIsolationScope)()) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[BugTrack] Cannot track this invocation. Telemetry captured after the invocation ends may not be delivered.");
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
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	if (isolationScope === (0, _bugtrack_core.getDefaultIsolationScope)()) return;
	return isolationScope.refs[INVOCATION_STATE];
}
exports.getInvocationState = getInvocationState;
exports.getInvocationWaitUntil = getInvocationWaitUntil;
exports.setInvocationState = setInvocationState;

//# sourceMappingURL=invocationContext.js.map