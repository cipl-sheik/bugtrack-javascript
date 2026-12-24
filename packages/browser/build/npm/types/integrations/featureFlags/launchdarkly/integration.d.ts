import type { LDInspectionFlagUsedHandler } from './types';
/**
 * BugTrack integration for capturing feature flag evaluations from LaunchDarkly.
 *
 * See the [feature flag documentation](https://develop.bugtrack.dev/sdk/expected-features/#feature-flags) for more information.
 *
 * @example
 * ```
 * import * as BugTrack from '@bugtrack/browser';
 * import {launchDarklyIntegration, buildLaunchDarklyFlagUsedHandler} from '@bugtrack/browser';
 * import * as LaunchDarkly from 'launchdarkly-js-client-sdk';
 *
 * BugTrack.init(..., integrations: [launchDarklyIntegration()])
 * const ldClient = LaunchDarkly.initialize(..., {inspectors: [buildLaunchDarklyFlagUsedHandler()]});
 * ```
 */
export declare const launchDarklyIntegration: () => import("@bugtrack/core").Integration & {
    name: "LaunchDarkly";
};
/**
 * LaunchDarkly hook to listen for and buffer flag evaluations. This needs to
 * be registered as an 'inspector' in LaunchDarkly initialize() options,
 * separately from `launchDarklyIntegration`. Both the hook and the integration
 * are needed to capture LaunchDarkly flags.
 */
export declare function buildLaunchDarklyFlagUsedHandler(): LDInspectionFlagUsedHandler;
//# sourceMappingURL=integration.d.ts.map