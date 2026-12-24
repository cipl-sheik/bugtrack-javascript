import type { Integration, Options } from '@bugtrack/core';
import type { NodeOptions } from '../types';
import { NodeClient } from './client';
/**
 * Get default integrations, excluding performance.
 */
export declare function getDefaultIntegrationsWithoutPerformance(): Integration[];
/** Get the default integrations for the Node SDK. */
export declare function getDefaultIntegrations(options: Options): Integration[];
/**
 * Initialize BugTrack for Node.
 */
export declare function init(options?: NodeOptions | undefined): NodeClient | undefined;
/**
 * Initialize BugTrack for Node, without any integrations added by default.
 */
export declare function initWithoutDefaultIntegrations(options?: NodeOptions | undefined): NodeClient | undefined;
//# sourceMappingURL=index.d.ts.map