import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/vite';
import type { ConfigEnv, Plugin } from 'vite';
import { getClientRelease, makeClientReleasePlugin } from './makeClientReleasePlugin';
import { makeConfigInjectorPlugin } from './makeConfigInjectorPlugin';
import { makeCustomBugTrackVitePlugins } from './makeCustomBugTrackVitePlugins';
import { makeEnableSourceMapsPlugin } from './makeEnableSourceMapsPlugin';
import { makeServerBuildCapturePlugin } from './makeServerBuildCapturePlugin';
import { makeTunnelBasePathPlugin } from './makeTunnelBasePathPlugin';
import type { BugTrackReactRouterBuildOptions } from './types';

/**
 * A Vite plugin for BugTrack that handles source map uploads and bundle size optimizations.
 *
 * @param options - Configuration options for the BugTrack Vite plugin
 * @param viteConfig - The Vite user config object
 * @returns An array of Vite plugins
 */
export async function bugtrackReactRouter(
  options: BugTrackReactRouterBuildOptions = {},
  viteConfig: ConfigEnv,
): Promise<Plugin[]> {
  const plugins: Plugin[] = [];

  plugins.push(makeConfigInjectorPlugin(options));
  plugins.push(makeServerBuildCapturePlugin());
  plugins.push(makeTunnelBasePathPlugin());

  if (process.env.NODE_ENV !== 'development' && viteConfig.command === 'build' && viteConfig.mode !== 'development') {
    plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));
    plugins.push(makeEnableSourceMapsPlugin(options));

    // Building the BugTrack plugins loads `.env.bugtrack-build-plugin`, which can set `BUGTRACK_RELEASE`, so the release is
    // resolved only after that.
    const bugtrackVitePlugins = await makeCustomBugTrackVitePlugins(options);
    const clientRelease = getClientRelease(options);
    if (clientRelease) {
      plugins.push(makeClientReleasePlugin(clientRelease));
    }
    plugins.push(...bugtrackVitePlugins);
  }

  return plugins;
}
