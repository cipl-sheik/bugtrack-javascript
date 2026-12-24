import { createBugTrackBuildPluginManager } from '@bugtrack/bundler-plugins/core';
import type { BuildTimeOptionsBase } from '@bugtrack/core';
import { createBugTrackNitroModule } from '@bugtrack/server-utils/nitro';
import type { BugTrackNitroOptions as BugTrackNitroModuleOptions } from '@bugtrack/server-utils/nitro';
import type { NitroConfig } from 'nitro/types';
import { createNitroModule } from './module';

export type BugTrackNitroOptions = BuildTimeOptionsBase & Pick<BugTrackNitroModuleOptions, 'serverConfigFile'>;

/**
 * Modifies the passed in Nitro configuration with automatic build-time instrumentation.
 */
export function withBugTrackConfig(config: NitroConfig, bugtrackOptions?: BugTrackNitroOptions): NitroConfig {
  return addBugTrackNitroModules(config, bugtrackOptions ?? {});
}

/**
 * Sets up the BugTrack Nitro module, useful for meta framework integrations.
 */
export function setupBugTrackNitroModule(
  config: NitroConfig,
  moduleOptions?: BugTrackNitroOptions,
  _serverConfigFile?: string,
): NitroConfig {
  // Framework SDKs add the code transform themselves and call `BugTrack.init()` their own way.
  return addBugTrackNitroModules(config, { ...moduleOptions, buildTimeInstrumentation: false, serverConfigFile: false });
}

function addBugTrackNitroModules(config: NitroConfig, options: BugTrackNitroOptions): NitroConfig {
  config.modules = [
    ...(config.modules || []),
    createNitroModule(),
    createBugTrackNitroModule(options, { createBuildPluginManager: createBugTrackBuildPluginManager }),
  ];

  return config;
}
