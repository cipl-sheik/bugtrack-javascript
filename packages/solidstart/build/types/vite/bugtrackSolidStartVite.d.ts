import type { Plugin, UserConfig } from 'vite';
import type { BugTrackSolidStartPluginOptions } from './types';
/**
 * Various BugTrack vite plugins to be used for SolidStart.
 */
export declare const bugtrackSolidStartVite: (options?: BugTrackSolidStartPluginOptions, tunnelBasePath?: string, runtimeRelease?: string) => Plugin[];
/**
 * Helper to add the BugTrack SolidStart vite plugin to a vite config.
 */
export declare const addBugTrackPluginToVite: (config: UserConfig | undefined, options: BugTrackSolidStartPluginOptions, tunnelBasePath?: string, runtimeRelease?: string) => UserConfig;
//# sourceMappingURL=bugtrackSolidStartVite.d.ts.map