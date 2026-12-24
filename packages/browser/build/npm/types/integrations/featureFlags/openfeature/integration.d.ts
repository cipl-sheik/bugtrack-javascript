import type { EvaluationDetails, HookContext, HookHints, JsonValue, OpenFeatureHook } from './types';
/**
 * Captures feature flag evaluations from OpenFeature, so the flags evaluated before an error show up on the event.
 *
 * See the [feature flag documentation](https://develop.bugtrack.dev/sdk/expected-features/#feature-flags) for more information.
 *
 * @example
 * ```
 * import * as BugTrack from "@bugtrack/browser";
 * import { OpenFeature } from "@openfeature/web-sdk";
 *
 * BugTrack.init(..., integrations: [BugTrack.openFeatureIntegration()]);
 * OpenFeature.setProvider(new MyProviderOfChoice());
 * OpenFeature.addHooks(new BugTrack.OpenFeatureIntegrationHook());
 * ```
 */
export declare const openFeatureIntegration: () => import("@bugtrack/core").Integration & {
    name: "OpenFeature";
};
/**
 * OpenFeature Hook class implementation.
 */
export declare class OpenFeatureIntegrationHook implements OpenFeatureHook {
    /**
     * Successful evaluation result.
     */
    after(_hookContext: Readonly<HookContext<JsonValue>>, evaluationDetails: EvaluationDetails<JsonValue>): void;
    /**
     * On error evaluation result.
     */
    error(hookContext: Readonly<HookContext<JsonValue>>, _error: unknown, _hookHints?: HookHints): void;
}
//# sourceMappingURL=integration.d.ts.map