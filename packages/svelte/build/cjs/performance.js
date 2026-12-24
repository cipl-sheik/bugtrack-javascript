let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let svelte = require("svelte");
const require_debug_build = require("./debug_build.js");
// src/performance.ts
const defaultTrackComponentOptions = {
	trackInit: true,
	trackUpdates: false
};
/**
* Tracks the Svelte component's initialization and mounting operation as well as
* updates and records them as spans.
*
* This function is injected automatically into your Svelte components' code
* if you are using the withBugTrackConfig wrapper.
*
* Alternatively, you can call it yourself if you don't want to use the preprocessor.
*/
function trackComponent(options) {
	const mergedOptions = {
		...defaultTrackComponentOptions,
		...options
	};
	const customComponentName = mergedOptions.componentName;
	const description = `<${customComponentName || "Svelte Component"}>`;
	if (mergedOptions.trackInit) recordInitSpan(customComponentName, description);
	if (mergedOptions.trackUpdates) try {
		recordUpdateSpans(customComponentName, description);
	} catch {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Cannot track component updates. This is likely because you're using Svelte 5 in Runes mode. Set `trackUpdates: false` in `withBugTrackConfig` or `trackComponent` to disable this warning.");
	}
}
function recordInitSpan(componentName, description) {
	const client = (0, _bugtrack_core.getClient)();
	const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
	const initSpan = (0, _bugtrack_core_browser.startInactiveSpan)({
		onlyIfParent: true,
		name: hasSpanStreaming ? componentName || _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK : description,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_MOUNT,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.svelte",
			[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
			...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
		}
	});
	(0, svelte.onMount)(() => {
		initSpan.end();
	});
}
function recordUpdateSpans(componentName, description) {
	let updateSpan;
	(0, svelte.beforeUpdate)(() => {
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		updateSpan = (0, _bugtrack_core_browser.startInactiveSpan)({
			onlyIfParent: true,
			name: hasSpanStreaming ? componentName || _bugtrack_core.UI_UPDATE_SPAN_NAME_FALLBACK : description,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_UPDATE,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.svelte",
				[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
			}
		});
	});
	(0, svelte.afterUpdate)(() => {
		if (!updateSpan) return;
		updateSpan.end();
		updateSpan = void 0;
	});
}
exports.trackComponent = trackComponent;

//# sourceMappingURL=performance.js.map