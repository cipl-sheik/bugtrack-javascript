import type { Integration, Options } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
/**
 * Get the default integrations for the AWSLambda SDK.
 */
export declare function getDefaultIntegrations(_options: Options): Integration[];
export interface AwsServerlessOptions extends NodeOptions {
    /**
     * If BugTrack events should be proxied through the Lambda extension when using the Lambda layer.
     * Defaults to `true` when using the Lambda layer.
     *
     * Can also be configured via the `BUGTRACK_LAYER_EXTENSION` environment variable.
     */
    useLayerExtension?: boolean;
    /**
     * Whether to skip spans for GET invocations of common static assets (favicon.ico, robots.txt, `.js`, images, etc.).
     * CORS preflight (`OPTIONS`) and `HEAD` invocations are always skipped.
     *
     * @default `true`
     */
    ignoreStaticAssets?: boolean;
}
/**
 * The `ignoreSpans` the SDK is initialized with: the user's own entries plus the default HTTP invocation filters.
 */
export declare function getIgnoreSpans(options: AwsServerlessOptions): NonNullable<Options['ignoreSpans']>;
/**
 * Initializes the BugTrack AWS Lambda SDK.
 *
 * @param options Configuration options for the SDK, @see {@link AWSLambdaOptions}.
 */
export declare function init(options?: AwsServerlessOptions): NodeClient | undefined;
//# sourceMappingURL=init.d.ts.map