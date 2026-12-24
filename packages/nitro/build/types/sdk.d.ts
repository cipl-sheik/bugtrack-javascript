import type { Integration } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
/**
 * Options for the Nitro SDK's `init()`.
 */
export interface NitroOptions extends NodeOptions {
    /**
     * Enables the BugTrack error handler for the Nitro error hook.
     *
     * When enabled, errors that Nitro handles are sent to BugTrack with the request and Nitro error context.
     * Disable it only if you capture these errors yourself.
     *
     * @default true
     */
    enableNitroErrorHandler?: boolean;
}
/**
 * Initializes the Nitro SDK
 */
export declare function init(options?: NitroOptions | undefined): NodeClient | undefined;
/**
 *  Get the default integrations for the Nitro SDK.
 *
 *  @returns The default integrations for the Nitro SDK.
 */
export declare function getDefaultIntegrations(options: NitroOptions): Integration[] | undefined;
//# sourceMappingURL=sdk.d.ts.map