let _bugtrack_core = require("@bugtrack/core");
// src/utils/bindingPropagation.ts
const PROPAGATE_TO_NONE = () => false;
/**
* Builds the per-binding predicate that decides whether a binding takes part in trace propagation.
*/
function createBindingPropagationResolver(bindings) {
	if (!bindings?.length) return PROPAGATE_TO_NONE;
	return (bindingName) => (0, _bugtrack_core.matchesTracePropagationTargets)(bindingName, bindings, true);
}
/**
* Builds the per-binding predicate that decides whether a binding takes part in RPC trace
* propagation.
*
* Callers only. Receivers continue an incoming trace whenever one arrives, so they have nothing to
* match against.
*/
function createRpcPropagationResolver(options) {
	return createBindingPropagationResolver(options?.rpcTracePropagationBindings);
}
exports.createBindingPropagationResolver = createBindingPropagationResolver;
exports.createRpcPropagationResolver = createRpcPropagationResolver;

//# sourceMappingURL=bindingPropagation.js.map