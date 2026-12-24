import type { StatsigClient } from './types';
/**
 * BugTrack integration for capturing feature flag evaluations from the Statsig js-client SDK.
 *
 * See the [feature flag documentation](https://develop.bugtrack.dev/sdk/expected-features/#feature-flags) for more information.
 *
 * @example
 * ```
 * import { StatsigClient } from '@statsig/js-client';
 * import * as BugTrack from '@bugtrack/browser';
 *
 * const statsigClient = new StatsigClient();
 *
 * BugTrack.init({
 *   dsn: '___PUBLIC_DSN___',
 *   integrations: [BugTrack.statsigIntegration({featureFlagClient: statsigClient})],
 * });
 *
 * await statsigClient.initializeAsync();  // or statsigClient.initializeSync();
 *
 * const result = statsigClient.checkGate('my-feature-gate');
 * BugTrack.captureException(new Error('something went wrong'));
 * ```
 */
export declare const statsigIntegration: (args_0: {
    featureFlagClient: StatsigClient;
}) => import("@bugtrack/core").Integration & {
    name: "Statsig";
};
//# sourceMappingURL=integration.d.ts.map