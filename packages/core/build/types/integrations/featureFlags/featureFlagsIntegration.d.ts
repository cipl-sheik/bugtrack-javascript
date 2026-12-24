import { type Integration, type IntegrationFn } from '../../types/integration';
export interface FeatureFlagsIntegration extends Integration {
    addFeatureFlag: (name: string, value: unknown) => void;
}
/**
 * BugTrack integration for buffering feature flag evaluations manually with an API, and
 * capturing them on error events and spans.
 *
 * See the [feature flag documentation](https://develop.bugtrack.dev/sdk/expected-features/#feature-flags) for more information.
 *
 * @example
 * ```
 * import * as BugTrack from '@bugtrack/browser';
 * import { type FeatureFlagsIntegration } from '@bugtrack/browser';
 *
 * // Setup
 * BugTrack.init(..., integrations: [BugTrack.featureFlagsIntegration()])
 *
 * // Verify
 * const flagsIntegration = BugTrack.getClient()?.getIntegrationByName<FeatureFlagsIntegration>('FeatureFlags');
 * if (flagsIntegration) {
 *   flagsIntegration.addFeatureFlag('my-flag', true);
 * } else {
 *   // check your setup
 * }
 * BugTrack.captureException(new Error('broke')); // 'my-flag' should be captured to this BugTrack event.
 * ```
 */
export declare const featureFlagsIntegration: IntegrationFn<FeatureFlagsIntegration>;
//# sourceMappingURL=featureFlagsIntegration.d.ts.map