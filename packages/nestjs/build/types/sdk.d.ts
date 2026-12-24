import type { Integration } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
/**
 * Initializes the NestJS SDK
 */
export declare function init(options?: NodeOptions | undefined): NodeClient | undefined;
/** Get the default integrations for the NestJS SDK. */
export declare function getDefaultIntegrations(options: NodeOptions): Integration[] | undefined;
//# sourceMappingURL=sdk.d.ts.map