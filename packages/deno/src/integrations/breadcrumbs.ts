import type { Client, Event as BugTrackEvent, IntegrationFn } from '@bugtrack/core';
import { addBreadcrumb, consoleSandbox, defineIntegration, getClient, getEventDescription } from '@bugtrack/core';

interface BreadcrumbsOptions {
  bugtrack: boolean;

  /**
   * @deprecated Fetch breadcrumbs are recorded by `fetchIntegration`. Disable them with
   * `fetchIntegration({ breadcrumbs: false })` instead. This option no longer has any effect and
   * will be removed in a future major version.
   */
  fetch: boolean;
}

const INTEGRATION_NAME = 'Breadcrumbs' as const;

/**
 * Note: This `breadcrumbsIntegration` is almost the same as the one from @bugtrack/browser.
 * The Deno-version does not support browser-specific APIs like dom, xhr and history.
 */
const _breadcrumbsIntegration = ((options: Partial<BreadcrumbsOptions> = {}) => {
  if ('fetch' in options) {
    consoleSandbox(() => {
      console.warn(
        '[BugTrack] `breadcrumbsIntegration({ fetch })` is deprecated and no longer has any effect. Fetch breadcrumbs are recorded by `fetchIntegration`; disable them with `fetchIntegration({ breadcrumbs: false })`.',
      );
    });
  }

  const _options = {
    bugtrack: true,
    ...options,
  };

  return {
    name: INTEGRATION_NAME,
    setup(client) {
      if (_options.bugtrack) {
        client.on('beforeSendEvent', _getBugTrackBreadcrumbHandler(client));
      }
    },
  };
}) satisfies IntegrationFn;

/**
 * Records a breadcrumb for each event that BugTrack sends. Console breadcrumbs come from `consoleIntegration`.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     BugTrack.breadcrumbsIntegration(),
 *   ],
 * })
 * ```
 */
export const breadcrumbsIntegration = defineIntegration(_breadcrumbsIntegration);

/**
 * Adds a breadcrumb for BugTrack events or transactions if this option is enabled.
 *
 */
function _getBugTrackBreadcrumbHandler(client: Client): (event: BugTrackEvent) => void {
  return function addBugTrackBreadcrumb(event: BugTrackEvent): void {
    if (getClient() !== client) {
      return;
    }

    addBreadcrumb(
      {
        category: `bugtrack.${event.type === 'transaction' ? 'transaction' : 'event'}`,
        event_id: event.event_id,
        level: event.level,
        message: getEventDescription(event),
      },
      {
        event,
      },
    );
  };
}
