import type { IntegrationFn } from '@bugtrack/core';
import { growthbookIntegration as coreGrowthbookIntegration } from '@bugtrack/core';
import type { GrowthBookClass } from './types';

/**
 * BugTrack integration for capturing feature flag evaluations from GrowthBook.
 *
 * See the feature flag documentation: https://develop.bugtrack.dev/sdk/expected-features/#feature-flags
 *
 * @example
 * ```
 * import { GrowthBook } from '@growthbook/growthbook';
 * import * as BugTrack from '@bugtrack/browser';
 *
 * BugTrack.init({
 *   dsn: '___PUBLIC_DSN___',
 *   integrations: [BugTrack.growthbookIntegration({ growthbookClass: GrowthBook })],
 * });
 *
 * const gb = new GrowthBook();
 * gb.isOn('my-feature');
 * BugTrack.captureException(new Error('something went wrong'));
 * ```
 */
export const growthbookIntegration = (({ growthbookClass }: { growthbookClass: GrowthBookClass }) =>
  coreGrowthbookIntegration({ growthbookClass })) satisfies IntegrationFn;
