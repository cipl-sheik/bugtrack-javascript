import type { Client } from '@bugtrack/core';
import type { HonoBunOptions } from './middleware';
/**
 * Initializes BugTrack for Hono running in a Bun runtime environment.
 *
 * In general, it is recommended to initialize BugTrack via the `bugtrack()` middleware, as it sets up everything by default and calls `init` internally.
 *
 * When manually calling `init`, add the `honoIntegration` to the `integrations` array to set up the Hono integration.
 */
export declare function init(options: HonoBunOptions): Client | undefined;
//# sourceMappingURL=sdk.d.ts.map