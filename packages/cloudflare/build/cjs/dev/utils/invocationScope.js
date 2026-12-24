let _bugtrack_core = require("@bugtrack/core");
const require_invocationContext = require("./invocationContext.js");
// src/utils/invocationScope.ts
const constructionScopes = /* @__PURE__ */ new WeakSet();
/**
* Runs a Durable Object constructor on a forked isolation scope.
*
* Async work the constructor starts, such as a `blockConcurrencyWhile` callback, runs after the RPC
* wrappers are installed and inherits this scope, so the calls it makes to the instance's own methods
* are not treated as incoming RPC calls. The scope is not an invocation: an instrumented handler that
* this work calls still forks a scope of its own. No flush follows the constructor, so its telemetry is
* sent at once and kept alive by the `waitUntil` of the Durable Object.
*/
function withConstructionIsolationScope(callback, context) {
	if ((0, _bugtrack_core.getIsolationScope)() !== (0, _bugtrack_core.getDefaultIsolationScope)()) return callback();
	return (0, _bugtrack_core.withIsolationScope)((scope) => {
		constructionScopes.add(scope);
		require_invocationContext.setInvocationState(scope, {
			ctx: context,
			flushPointReached: true
		});
		return callback();
	});
}
/**
* Runs `callback` on the isolation scope for the current invocation.
*
* An instrumented handler is either the entry point of an invocation or reentrant — reached from
* another instrumented handler already serving the same invocation (a Durable Object method calling
* its own `fetch`, an RPC method reaching a sibling method). Only the entry point may fork:
*
* - Forking at the entry point is mandatory. `setUser`/`setTag` write to the isolation scope, and a
*   Durable Object's isolation scope outlives the invocation that touched it, so without a fork one
*   invocation's user and tags reappear on the next invocation's events in the same isolate.
*   Forking clones, so request data set by an enclosing wrapper is still inherited.
* - Forking again when reentrant would be wrong. Everything below the entry point is one logical
*   unit of work: a nested call must see what the caller set and be able to add to it, the way it
*   would if the SDK were not wrapping it at all.
*
* The AsyncLocalStorage strategy hands the default isolation scope back whenever no invocation is in
* flight, and a forked one while inside `withIsolationScope`. Reference-comparing against the default
* and the construction scopes (see {@link withConstructionIsolationScope}) is therefore enough to tell
* the two cases apart. The stack fallback does not fork, so it reports the default scope even inside an
* invocation; there the fork degrades to a no-op, which the stack strategy tolerates. This matches the
* approach used by `patchEventHandler` in Nuxt.
*/
function withInvocationIsolationScope(callback, context) {
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	const isEntryPoint = isolationScope === (0, _bugtrack_core.getDefaultIsolationScope)() || constructionScopes.has(isolationScope);
	const newIsolationScope = isEntryPoint ? isolationScope.clone() : isolationScope;
	if (isEntryPoint) require_invocationContext.setInvocationState(newIsolationScope, { ctx: context });
	return (0, _bugtrack_core.withIsolationScope)(newIsolationScope, () => callback(newIsolationScope));
}
exports.withConstructionIsolationScope = withConstructionIsolationScope;
exports.withInvocationIsolationScope = withInvocationIsolationScope;

//# sourceMappingURL=invocationScope.js.map