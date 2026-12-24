import type { ConfigEnv, Plugin } from 'vite';
import type { BugTrackReactRouterBuildOptions } from './types';
/**
 * A Vite plugin for BugTrack that handles source map uploads and bundle size optimizations.
 *
 * @param options - Configuration options for the BugTrack Vite plugin
 * @param viteConfig - The Vite user config object
 * @returns An array of Vite plugins
 */
export declare function bugtrackReactRouter(options: BugTrackReactRouterBuildOptions | undefined, viteConfig: ConfigEnv): Promise<Plugin[]>;
//# sourceMappingURL=plugin.d.ts.map