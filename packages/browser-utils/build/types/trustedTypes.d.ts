/** The base URL that `lazyLoadIntegration` loads bundles from. */
export declare function getCdnBaseUrl(): string;
/**
 * Returns `url` as a value for script URL sinks (`script.src`, `new Worker()`) on pages that enforce Trusted Types.
 *
 * This is a `TrustedScriptURL` (typed as `string`, like the sinks in the DOM lib) if the policy could be created, and
 * the unchanged string otherwise. With a policy, it throws for URLs the SDK is not expected to load.
 */
export declare function getTrustedScriptURL(url: string): string;
//# sourceMappingURL=trustedTypes.d.ts.map