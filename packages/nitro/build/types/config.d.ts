import type { BuildTimeOptionsBase } from '@bugtrack/core';
import type { BugTrackNitroOptions as BugTrackNitroModuleOptions } from '@bugtrack/server-utils/nitro';
import type { NitroConfig } from 'nitro/types';
export type BugTrackNitroOptions = BuildTimeOptionsBase & Pick<BugTrackNitroModuleOptions, 'serverConfigFile'>;
/**
 * Modifies the passed in Nitro configuration with automatic build-time instrumentation.
 */
export declare function withBugTrackConfig(config: NitroConfig, bugtrackOptions?: BugTrackNitroOptions): NitroConfig;
/**
 * Sets up the BugTrack Nitro module, useful for meta framework integrations.
 */
export declare function setupBugTrackNitroModule(config: NitroConfig, moduleOptions?: BugTrackNitroOptions, _serverConfigFile?: string): NitroConfig;
//# sourceMappingURL=config.d.ts.map