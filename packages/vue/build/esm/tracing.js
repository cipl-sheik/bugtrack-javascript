import { getActiveSpan, getClient, startInactiveSpan } from "@bugtrack/browser";
import { UI_MOUNT_SPAN_NAME_FALLBACK, UI_RENDER_SPAN_NAME_FALLBACK, UI_UNMOUNT_SPAN_NAME_FALLBACK, UI_UPDATE_SPAN_NAME_FALLBACK, debug, hasSpanStreamingEnabled, timestampInSeconds, uniq } from "@bugtrack/core";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, UI_COMPONENT_NAME } from "@bugtrack/conventions/attributes";
import { UI_MOUNT, UI_RENDER, UI_UNMOUNT, UI_UPDATE } from "@bugtrack/conventions/op";
import { DEFAULT_HOOKS } from "./constants.js";
import { DEBUG_BUILD } from "./debug-build.js";
import { formatComponentName } from "./vendor/components.js";
// src/tracing.ts
const VUE_OPERATION_TO_SPAN_OP = {
	activate: UI_MOUNT,
	create: UI_MOUNT,
	mount: UI_MOUNT,
	update: UI_UPDATE,
	unmount: UI_UNMOUNT,
	destroy: UI_UNMOUNT
};
const VUE_OPERATION_TO_SPAN_NAME_FALLBACK = {
	activate: UI_MOUNT_SPAN_NAME_FALLBACK,
	create: UI_MOUNT_SPAN_NAME_FALLBACK,
	mount: UI_MOUNT_SPAN_NAME_FALLBACK,
	update: UI_UPDATE_SPAN_NAME_FALLBACK,
	unmount: UI_UNMOUNT_SPAN_NAME_FALLBACK,
	destroy: UI_UNMOUNT_SPAN_NAME_FALLBACK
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
	const hooks = uniq((options.hooks || []).concat(DEFAULT_HOOKS));
	const mixins = {};
	const rootComponentSpanFinalTimeout = options.timeout || 2e3;
	for (const operation of hooks) {
		const internalHooks = HOOKS[operation];
		if (!internalHooks) {
			DEBUG_BUILD && debug.warn(`Unknown hook: ${operation}`);
			continue;
		}
		for (const internalHook of internalHooks) mixins[internalHook] = function() {
			const isRootComponent = this.$root === this;
			const client = getClient();
			const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
			const componentName = formatComponentName(this, false);
			const innerName = componentName.match(/^<([^\s]*)>(?: at [^\s]*)?$/)?.[1] ?? componentName;
			const conventionComponentName = innerName === "Anonymous" ? void 0 : innerName;
			if (isRootComponent) {
				const description = "Application Render";
				this.$_bugtrackRootComponentSpan = this.$_bugtrackRootComponentSpan || startInactiveSpan({
					name: hasSpanStreaming ? conventionComponentName || UI_RENDER_SPAN_NAME_FALLBACK : description,
					attributes: {
						[BUGTRACK_OP]: UI_RENDER,
						[BUGTRACK_ORIGIN]: "auto.ui.vue",
						[UI_COMPONENT_NAME]: conventionComponentName || void 0,
						...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }
					},
					onlyIfParent: true
				});
				maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
			}
			if (!(isRootComponent || (Array.isArray(options.trackComponents) ? findTrackComponent(options.trackComponents, componentName) : options.trackComponents))) {
				maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
				return;
			}
			this.$_bugtrackComponentSpans = this.$_bugtrackComponentSpans || {};
			const isBeforeHook = internalHook === internalHooks[0];
			const activeSpan = this.$root?.$_bugtrackRootComponentSpan || getActiveSpan();
			if (isBeforeHook) {
				if (activeSpan) {
					const oldSpan = this.$_bugtrackComponentSpans[operation];
					if (oldSpan) oldSpan.end();
					const description = `Vue ${componentName}`;
					this.$_bugtrackComponentSpans[operation] = startInactiveSpan({
						name: hasSpanStreaming ? conventionComponentName || VUE_OPERATION_TO_SPAN_NAME_FALLBACK[operation] : description,
						attributes: {
							[BUGTRACK_OP]: VUE_OPERATION_TO_SPAN_OP[operation],
							[BUGTRACK_ORIGIN]: "auto.ui.vue",
							[UI_COMPONENT_NAME]: conventionComponentName || void 0,
							...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }
						},
						onlyIfParent: true
					});
				}
			} else {
				const span = this.$_bugtrackComponentSpans[operation];
				if (!span) return;
				span.end();
				maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
			}
		};
	}
	return mixins;
};
export { createTracingMixins, findTrackComponent };

//# sourceMappingURL=tracing.js.map