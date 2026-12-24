let _bugtrack_core = require("@bugtrack/core");
// src/pinia.ts
const DEFAULT_PINIA_PLUGIN_OPTIONS = {
	attachPiniaState: true,
	addBreadcrumbs: true,
	actionTransformer: (action) => action,
	stateTransformer: (state) => state
};
const getAllStoreStates = (pinia, stateTransformer) => {
	const states = {};
	try {
		Object.keys(pinia.state.value).forEach((storeId) => {
			states[storeId] = pinia.state.value[storeId];
		});
		return stateTransformer ? stateTransformer(states) : states;
	} catch {
		return states;
	}
};
const createBugTrackPiniaPlugin = (userOptions) => {
	const options = {
		...DEFAULT_PINIA_PLUGIN_OPTIONS,
		...userOptions
	};
	const plugin = ({ store, pinia }) => {
		options.attachPiniaState !== false && (0, _bugtrack_core.getGlobalScope)().addEventProcessor((event, hint) => {
			try {
				const filename = `pinia_state_all_stores_${(/* @__PURE__ */ new Date()).toTimeString().split(" ")[0]}.json`;
				if (!hint.attachments?.some((attachment) => attachment.filename.startsWith("pinia_state_all_stores_"))) hint.attachments = [...hint.attachments || [], {
					filename,
					data: JSON.stringify(getAllStoreStates(pinia, options.stateTransformer))
				}];
			} catch {}
			return event;
		});
		store.$onAction((context) => {
			context.after(() => {
				const transformedActionName = options.actionTransformer(context.name);
				if (typeof transformedActionName !== "undefined" && transformedActionName !== null && options.addBreadcrumbs !== false) (0, _bugtrack_core.addBreadcrumb)({
					category: "pinia.action",
					message: `Store: ${store.$id} | Action: ${transformedActionName}`,
					level: "info"
				});
				const allStates = getAllStoreStates(pinia, options.stateTransformer);
				const scope = (0, _bugtrack_core.getCurrentScope)();
				const currentState = scope.getScopeData().contexts.state;
				if (typeof allStates !== "undefined" && allStates !== null) {
					const normalizationDepth = ((0, _bugtrack_core.getClient)()?.getOptions())?.normalizeDepth || 3;
					const piniaStateContext = {
						type: "pinia",
						value: allStates
					};
					const newState = {
						...currentState || {},
						state: piniaStateContext
					};
					(0, _bugtrack_core.setNormalizationDepthOverrideHint)(newState, 3 + normalizationDepth);
					scope.setContext("state", newState);
				} else scope.setContext("state", {
					...currentState || {},
					state: {
						type: "pinia",
						value: "undefined"
					}
				});
			});
		});
	};
	return plugin;
};
exports.createBugTrackPiniaPlugin = createBugTrackPiniaPlugin;

//# sourceMappingURL=pinia.js.map