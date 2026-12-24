import type { addBreadcrumb, captureEvent, captureException, captureMessage, Scope } from '@bugtrack/core';
import type { showReportDialog } from './report-dialog';
import type { forceLoad, init, onLoad } from './sdk';

/** Queued calls are replayed once the SDK loads, so they can't return the SDK method's result. */
type Queued<Fn> = Fn extends (...args: infer Args) => unknown ? (...args: Args) => void : never;

/**
 * The subset of the BugTrack browser API that is safe to call on the CDN loader's
 * `window.BugTrack` stub before the full SDK has loaded.
 *
 * Any other SDK API needs to be wrapped in `BugTrack.onLoad()`. Inside the callback, the full SDK is
 * loaded, so `window.BugTrack` can be cast to the full SDK type.
 *
 * @example
 * ```ts
 * import type * as BugTrackBrowser from '@bugtrack/browser';
 * import type { LoaderBugTrack } from '@bugtrack/browser';
 *
 * declare global {
 *   interface Window {
 *     BugTrack: LoaderBugTrack;
 *   }
 * }
 *
 * window.BugTrack.captureException(new Error('Something went wrong'));
 *
 * window.BugTrack.onLoad(() => {
 *   const BugTrack = window.BugTrack as typeof BugTrackBrowser;
 *   BugTrack.init({ release: 'my-app@1.0.0' });
 *   BugTrack.addIntegration(BugTrack.replayIntegration());
 * });
 * ```
 */
export interface LoaderBugTrack {
  init: Queued<typeof init>;
  addBreadcrumb: Queued<typeof addBreadcrumb>;
  captureMessage: Queued<typeof captureMessage>;
  captureException: Queued<typeof captureException>;
  captureEvent: Queued<typeof captureEvent>;
  showReportDialog: Queued<typeof showReportDialog>;
  // Only the callback overload: there's no way to get hold of a `Scope` before the SDK has loaded.
  withScope: (callback: (scope: Scope) => void) => void;
  onLoad: typeof onLoad;
  forceLoad: typeof forceLoad;
}
