let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_constants = require("./constants.js");
const require_debug_build = require("./debug-build.js");
const require_components = require("./vendor/components.js");
// src/tracing.ts
const VUE_OPERATION_TO_SPAN_OP = {
	activate: _bugtrack_conventions_op.UI_MOUNT,
	create: _bugtrack_conventions_op.UI_MOUNT,
	mount: _bugtrack_conventions_op.UI_MOUNT,
	update: _bugtrack_conventions_op.UI_UPDATE,
	unmount: _bugtrack_conventions_op.UI_UNMOUNT,
	destroy: _bugtrack_conventions_op.UI_UNMOUNT
};
const VUE_OPERATION_TO_SPAN_NAME_FALLBACK = {
	activate: _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK,
	create: _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK,
	mount: _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK,
	update: _bugtrack_core.UI_UPDATE_SPAN_NAME_FALLBACK,
	unmount: _bugtrack_core.UI_UNMOUNT_SPAN_NAME_FALLBACK,
	destroy: _bugtrack_core.UI_UNMOUNT_SPAN_NAME_FALLBACK
};
const HOOKS = {
	activate: ["activated", "deactivated"],
	create: ["beforeCreate", "created"],
	unmount: ["beforeUnmount", "unmounted"],
	destroy: ["beforeDestroy", "destroyed"],
	mount: ["beforeMount", "mounted"],
	update: ["beforeUpdate", "updated"]
};
/**
* End the root component span once no render activity happened for `timeout` (a debounce).
*
* All debounce state lives on `$root`, so hooks from every component share one timer. Each component
* only writes a timestamp (no new timer is created). So mounting any number of components uses a single timer.
*/
function maybeEndRootComponentSpan(vm, timestamp, timeout) {
	const root = vm.$root;
	root.$_bugtrackRootComponentSpanActivity = timestamp;
	if (!root.$_bugtrackRootComponentSpanTimer) scheduleRootComponentSpanEnd(root, timestamp, timeout);
}
/**
* Fires `delayMs` after the activity that scheduled it. Activity recorded in the meantime pushes
* the deadline out by the recorded gap, so the span always ends at the last activity timestamp.
*/
function scheduleRootComponentSpanEnd(root, activityWhenScheduled, delayMs) {
	root.$_bugtrackRootComponentSpanTimer = setTimeout(() => {
		root.$_bugtrackRootComponentSpanTimer = void 0;
		const lastActivity = root.$_bugtrackRootComponentSpanActivity ?? activityWhenScheduled;
		if (lastActivity > activityWhenScheduled) {
			scheduleRootComponentSpanEnd(root, lastActivity, (lastActivity - activityWhenScheduled) * 1e3);
			return;
		}
		if (root.$_bugtrackRootComponentSpan) {
			root.$_bugtrackRootComponentSpan.end(lastActivity);
			root.$_bugtrackRootComponentSpan = void 0;
		}
	}, delayMs);
}
/** Find if the current component exists in the provided `TracingOptions.trackComponents` array option. */
function findTrackComponent(trackComponents, formattedName) {
	function extractComponentName(name) {
		return name.replace(/^<([^\s]*)>(?: at [^\s]*)?$/, "$1");
	}
	return trackComponents.some((compo) => {
		return extractComponentName(formattedName) === extractComponentName(compo);
	});
}
const createTracingMixins = (options = {}) => {
	const hooks = (0, _bugtrack_core.uniq)((options.hooks || []).concat(require_constants.DEFAULT_HOOKS));
	const mixins = {};
	const rootComponentSpanFinalTimeout = options.timeout || 2e3;
	for (const operation of hooks) {
		const internalHooks = HOOKS[operation];
		if (!internalHooks) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`Unknown hook: ${operation}`);
			continue;
		}
		for (const internalHook of internalHooks) mixins[internalHook] = function() {
			const isRootComponent = this.$root === this;
			const client = (0, _bugtrack_browser.getClient)();
			const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
			const componentName = require_components.formatComponentName(this, false);
			const innerName = componentName.match(/^<([^\s]*)>(?: at [^\s]*)?$/)?.[1] ?? componentName;
			const conventionComponentName = innerName === "Anonymous" ? void 0 : innerName;
			if (isRootComponent) {
				const description = "Application Render";
				this.$_bugtrackRootComponentSpan = this.$_bugtrackRootComponentSpan || (0, _bugtrack_browser.startInactiveSpan)({
					name: hasSpanStreaming ? conventionComponentName || _bugtrack_core.UI_RENDER_SPAN_NAME_FALLBACK : description,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_RENDER,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.vue",
						[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: conventionComponentName || void 0,
						...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
					},
					onlyIfParent: true
				});
				maybeEndRootComponentSpan(this, (0, _bugtrack_core.timestampInSeconds)(), rootComponentSpanFinalTimeout);
			}
			if (!(isRootComponent || (Array.isArray(options.trackComponents) ? findTrackComponent(options.trackComponents, componentName) : options.trackComponents))) {
				maybeEndRootComponentSpan(this, (0, _bugtrack_core.timestampInSeconds)(), rootComponentSpanFinalTimeout);
				return;
			}
			this.$_bugtrackComponentSpans = this.$_bugtrackComponentSpans || {};
			const isBeforeHook = internalHook === internalHooks[0];
			const activeSpan = this.$root?.$_bugtrackRootComponentSpan || (0, _bugtrack_browser.getActiveSpan)();
			if (isBeforeHook) {
				if (activeSpan) {
					const oldSpan = this.$_bugtrackComponentSpans[operation];
					if (oldSpan) oldSpan.end();
					const description = `Vue ${componentName}`;
					this.$_bugtrackComponentSpans[operation] = (0, _bugtrack_browser.startInactiveSpan)({
						name: hasSpanStreaming ? conventionComponentName || VUE_OPERATION_TO_SPAN_NAME_FALLBACK[operation] : description,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: VUE_OPERATION_TO_SPAN_OP[operation],
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.vue",
							[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: conventionComponentName || void 0,
							...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
						},
						onlyIfParent: true
					});
				}
			} else {
				const span = this.$_bugtrackComponentSpans[operation];
				if (!span) return;
				span.end();
				maybeEndRootComponentSpan(this, (0, _bugtrack_core.timestampInSeconds)(), rootComponentSpanFinalTimeout);
			}
		};
	}
	return mixins;
};
exports.createTracingMixins = createTracingMixins;
exports.findTrackComponent = findTrackComponent;

//# sourceMappingURL=tracing.js.map