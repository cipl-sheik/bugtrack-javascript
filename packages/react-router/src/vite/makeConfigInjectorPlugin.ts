import { type Plugin } from 'vite';
import type { BugTrackReactRouterBuildOptions } from './types';

/**
 * Creates a Vite plugin that injects the BugTrack options into the global Vite config.
 * This ensures the bugtrackConfig is available to other components that need access to it,
 * like the buildEnd hook.
 *
 * @param options - Configuration options for the BugTrack Vite plugin
 * @returns A Vite plugin that injects bugtrackConfig into the global config
 */
export function makeConfigInjectorPlugin(options: BugTrackReactRouterBuildOptions): Plugin {
  return {
    name: 'bugtrack-react-router-config-injector',
    enforce: 'pre',
    config(config) {
      return {
        ...config,
        bugtrackConfig: options,
      };
    },
  };
}
