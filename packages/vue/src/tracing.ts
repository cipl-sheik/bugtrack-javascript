import { getActiveSpan, getClient, startInactiveSpan } from '@bugtrack/browser';
import type { Span } from '@bugtrack/core';
import {
  debug,
  hasSpanStreamingEnabled,
  timestampInSeconds,
  UI_MOUNT_SPAN_NAME_FALLBACK,
  UI_RENDER_SPAN_NAME_FALLBACK,
  UI_UNMOUNT_SPAN_NAME_FALLBACK,
  UI_UPDATE_SPAN_NAME_FALLBACK,
  uniq,
} from '@bugtrack/core';
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, UI_COMPONENT_NAME, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { UI_MOUNT, UI_RENDER, UI_UNMOUNT, UI_UPDATE } from '@bugtrack/conventions/op';
import { DEFAULT_HOOKS, DEFAULT_ROOT_SPAN_TIMEOUT } from './constants';
import { DEBUG_BUILD } from './debug-build';
import type { Hook, Operation, TracingOptions, ViewModel, Vue } from './types';
import { formatComponentName } from './vendor/components';

// Maps each Vue lifecycle operation to a cross-framework span op.
const VUE_OPERATION_TO_SPAN_OP: Record<Operation, string> = {
  activate: UI_MOUNT,
  create: UI_MOUNT,
  mount: UI_MOUNT,
  update: UI_UPDATE,
  unmount: UI_UNMOUNT,
  destroy: UI_UNMOUNT,
};

const VUE_OPERATION_TO_SPAN_NAME_FALLBACK: Record<Operation, string> = {
  activate: UI_MOUNT_SPAN_NAME_FALLBACK,
  create: UI_MOUNT_SPAN_NAME_FALLBACK,
  mount: UI_MOUNT_SPAN_NAME_FALLBACK,
  update: UI_UPDATE_SPAN_NAME_FALLBACK,
  unmount: UI_UNMOUNT_SPAN_NAME_FALLBACK,
  destroy: UI_UNMOUNT_SPAN_NAME_FALLBACK,
};

export type Mixins = Parameters<Vue['mixin']>[0];

export interface VueBugTrack extends ViewModel {
  readonly $root: VueBugTrack;
  $_bugtrackComponentSpans?: {
    [key: string]: Span | undefined;
  };
  $_bugtrackRootComponentSpan?: Span;
  $_bugtrackRootComponentSpanTimer?: ReturnType<typeof setTimeout>;
  $_bugtrackRootComponentSpanActivity?: number;
}

// Mappings from operation to corresponding lifecycle hook.
const HOOKS: { [key in Operation]: Hook[] } = {
  activate: ['activated', 'deactivated'],
  create: ['beforeCreate', 'created'],
  // Vue 3
  unmount: ['beforeUnmount', 'unmounted'],
  // Vue 2
  destroy: ['beforeDestroy', 'destroyed'],
  mount: ['beforeMount', 'mounted'],
  update: ['beforeUpdate', 'updated'],
};

/**
 * End the root component span once no render activity happened for `timeout` (a debounce).
 *
 * All debounce state lives on `$root`, so hooks from every component share one timer. Each component
 * only writes a timestamp (no new timer is created). So mounting any number of components uses a single timer.
 */
function maybeEndRootComponentSpan(vm: VueBugTrack, timestamp: number, timeout: number): void {
  const root = vm.$root;
  root.$_bugtrackRootComponentSpanActivity = timestamp;

  if (!root.$_bugtrackRootComponentSpanTimer) {
    scheduleRootComponentSpanEnd(root, timestamp, timeout);
  }
}

/**
 * Fires `delayMs` after the activity that scheduled it. Activity recorded in the meantime pushes
 * the deadline out by the recorded gap, so the span always ends at the last activity timestamp.
 */
function scheduleRootComponentSpanEnd(root: VueBugTrack, activityWhenScheduled: number, delayMs: number): void {
  root.$_bugtrackRootComponentSpanTimer = setTimeout(() => {
    root.$_bugtrackRootComponentSpanTimer = undefined;

    const lastActivity = root.$_bugtrackRootComponentSpanActivity ?? activityWhenScheduled;
    if (lastActivity > activityWhenScheduled) {
      // activity happened after this timer was scheduled: push the deadline out
      scheduleRootComponentSpanEnd(root, lastActivity, (lastActivity - activityWhenScheduled) * 1000);
      return;
    }

    if (root.$_bugtrackRootComponentSpan) {
      root.$_bugtrackRootComponentSpan.end(lastActivity);
      root.$_bugtrackRootComponentSpan = undefined;
    }
  }, delayMs);
}

/** Find if the current component exists in the provided `TracingOptions.trackComponents` array option. */
export function findTrackComponent(trackComponents: string[], formattedName: string): boolean {
  function extractComponentName(name: string): string {
    return name.replace(/^<([^\s]*)>(?: at [^\s]*)?$/, '$1');
  }

  const isMatched = trackComponents.some(compo => {
    return extractComponentName(formattedName) === extractComponentName(compo);
  });

  return isMatched;
}

export const createTracingMixins = (options: Partial<TracingOptions> = {}): Mixins => {
  const hooks = uniq((options.hooks || []).concat(DEFAULT_HOOKS));

  const mixins: Mixins = {};

  const rootComponentSpanFinalTimeout = options.timeout || DEFAULT_ROOT_SPAN_TIMEOUT;

  for (const operation of hooks) {
    // Retrieve corresponding hooks from Vue lifecycle.
    // eg. mount => ['beforeMount', 'mounted']
    const internalHooks = HOOKS[operation];
    if (!internalHooks) {
      DEBUG_BUILD && debug.warn(`Unknown hook: ${operation}`);
      continue;
    }

    for (const internalHook of internalHooks) {
      mixins[internalHook] = function (this: VueBugTrack) {
        const isRootComponent = this.$root === this;
        const client = getClient();
        const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
        const componentName = formatComponentName(this, false);
        const match = componentName.match(/^<([^\s]*)>(?: at [^\s]*)?$/);
        const innerName = match?.[1] ?? componentName;
        const conventionComponentName = innerName === 'Anonymous' ? undefined : innerName;

        // 1. Root Component span creation
        if (isRootComponent) {
          const description = 'Application Render';
          this.$_bugtrackRootComponentSpan =
            this.$_bugtrackRootComponentSpan ||
            startInactiveSpan({
              name: hasSpanStreaming ? conventionComponentName || UI_RENDER_SPAN_NAME_FALLBACK : description,
              attributes: {
                [BUGTRACK_OP]: UI_RENDER,
                [BUGTRACK_ORIGIN]: 'auto.ui.vue',
                [UI_COMPONENT_NAME]: conventionComponentName || undefined,
                ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }),
              },
              onlyIfParent: true,
            });

          // call debounced end function once directly, just in case no child components call it
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
        }

        // 2. Component tracking filter
        const shouldTrack =
          isRootComponent || // We always want to track the root component
          (Array.isArray(options.trackComponents)
            ? findTrackComponent(options.trackComponents, componentName)
            : options.trackComponents);

        // We always want to track root component
        if (!shouldTrack) {
          // even if we don't track `this` component, we still want to end the root span eventually
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
          return;
        }

        this.$_bugtrackComponentSpans = this.$_bugtrackComponentSpans || {};

        // 3. Span lifecycle management based on the hook type
        const isBeforeHook = internalHook === internalHooks[0];
        const activeSpan = this.$root?.$_bugtrackRootComponentSpan || getActiveSpan();

        if (isBeforeHook) {
          // Starting a new span in the "before" hook
          if (activeSpan) {
            // Cancel any existing span for this operation (safety measure)
            // We're actually not sure if it will ever be the case that cleanup hooks were not called.
            // However, we had users report that spans didn't end, so we end the span before
            // starting a new one, just to be sure.
            const oldSpan = this.$_bugtrackComponentSpans[operation];
            if (oldSpan) {
              oldSpan.end();
            }

            const description = `Vue ${componentName}`;

            this.$_bugtrackComponentSpans[operation] = startInactiveSpan({
              name: hasSpanStreaming
                ? conventionComponentName || VUE_OPERATION_TO_SPAN_NAME_FALLBACK[operation]
                : description,
              attributes: {
                [BUGTRACK_OP]: VUE_OPERATION_TO_SPAN_OP[operation],
                [BUGTRACK_ORIGIN]: 'auto.ui.vue',
                [UI_COMPONENT_NAME]: conventionComponentName || undefined,
                ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }),
              },
              // UI spans should only be created if there is an active root span (transaction)
              onlyIfParent: true,
            });
          }
        } else {
          // The span should already be added via the first handler call (in the 'before' hook)
          const span = this.$_bugtrackComponentSpans[operation];
          // The before hook did not start the tracking span, so the span was not added.
          // This is probably because it happened before there is an active transaction
          if (!span) return; // Skip if no span was created in the "before" hook
          span.end();

          // For any "after" hook, also schedule the root component span to end
          maybeEndRootComponentSpan(this, timestampInSeconds(), rootComponentSpanFinalTimeout);
        }
      };
    }
  }

  return mixins;
};
