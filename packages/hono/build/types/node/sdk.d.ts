import type { Client } from '@bugtrack/core';
import type { HonoNodeOptions } from './middleware';
/**
 * Initializes BugTrack for Hono running in a Node runtime environment.
 *
 * This function should be called in an `instrument.ts` file loaded via `--import` to set up BugTrack globally for the application.
 */
export declare function init(options: HonoNodeOptions): Client | undefined;
//# sourceMappingURL=sdk.d.ts.map