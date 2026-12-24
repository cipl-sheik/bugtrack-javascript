import type { VitePlugin } from '../orchestrion/bundler/vite';
import type { BugTrackNitroOptions } from './module';
import type { CreateNitroBuildPluginManager } from './sourceMaps';
export type BugTrackNitroVitePluginOptions = Pick<BugTrackNitroOptions, 'serverConfigFile'>;
/**
 * The Vite plugins that set up BugTrack in a Nitro app (`nitro/vite`).
 *
 * Like without BugTrack, Vite's `build.sourcemap` decides the source maps of the client and Nitro's `sourcemap` those
 * of the server. So the BugTrack Vite plugin handles the client, and the BugTrack Nitro module the server: the same way
 * as with the Nitro CLI.
 */
export declare function bugtrackNitroVitePlugins(options: BugTrackNitroOptions, createBuildPluginManager: CreateNitroBuildPluginManager | undefined): VitePlugin[];
//# sourceMappingURL=vite.d.ts.map