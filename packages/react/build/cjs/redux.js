let _bugtrack_core = require("@bugtrack/core");
// src/redux.ts
const ACTION_BREADCRUMB_CATEGORY = "redux.action";
const ACTION_BREADCRUMB_TYPE = "info";
const defaultOptions = {
	attachReduxState: true,
	actionTransformer: (action) => action,
	stateTransformer: (state) => state || null
};
/**
* Creates an enhancer that would be passed to Redux's createStore to log actions and the latest state to BugTrack.
*
* @param enhancerOptions Options to pass to the enhancer
*/
function createReduxEnhancer(enhancerOptions) {
	const options = {
		...defaultOptions,
		...enhancerOptions
	};
	return (next) => (reducer, initialState) => {
		options.attachReduxState && (0, _bugtrack_core.getGlobalScope)().addEventProcessor((event, hint) => {
			try {
				if (event.type === void 0 && event.contexts.state.state.type === "redux") hint.attachments = [...hint.attachments || [], {
					filename: "redux_state.json",
					data: JSON.stringify(event.contexts.state.state.value)
				}];
			} catch {}
			return event;
		});
		function bugtrackWrapReducer(reducer) {
			return (state, action) => {
				const newState = reducer(state, action);
				const scope = (0, _bugtrack_core.getCurrentScope)();
				const transformedAction = options.actionTransformer(action);
				if (typeof transformedAction !== "undefined" && transformedAction !== null) (0, _bugtrack_core.addBreadcrumb)({
					category: ACTION_BREADCRUMB_CATEGORY,
					data: transformedAction,
					type: ACTION_BREADCRUMB_TYPE
				});
				const transformedState = options.stateTransformer(newState);
				if (typeof transformedState !== "undefined" && transformedState !== null) {
					const normalizationDepth = ((0, _bugtrack_core.getClient)()?.getOptions())?.normalizeDepth || 3;
					const newStateContext = { state: {
						type: "redux",
						value: transformedState
					} };
					(0, _bugtrack_core.setNormalizationDepthOverrideHint)(newStateContext, 3 + normalizationDepth);
					scope.setContext("state", newStateContext);
				} else scope.setContext("state", null);
				const { configureScopeWithState } = options;
				if (typeof configureScopeWithState === "function") configureScopeWithState(scope, newState);
				return newState;
			};
		}
		const store = next(bugtrackWrapReducer(reducer), initialState);
		store.replaceReducer = new Proxy(store.replaceReducer, { apply: function(target, thisArg, args) {
			target.apply(thisArg, [bugtrackWrapReducer(args[0])]);
		} });
		return store;
	};
}
exports.createReduxEnhancer = createReduxEnhancer;

//# sourceMappingURL=redux.js.map