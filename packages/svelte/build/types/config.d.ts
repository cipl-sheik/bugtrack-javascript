import type { BugTrackSvelteConfigOptions, SvelteConfig } from './types';
/**
 * Add BugTrack options to the Svelte config to be exported from the user's `svelte.config.js` file.
 *
 * @param originalConfig The existing config to be exported prior to adding BugTrack
 * @param bugtrackOptions The configuration of the BugTrack-added options
 *
 * @return The wrapped and modified config to be exported
 */
export declare function withBugTrackConfig(originalConfig: SvelteConfig, bugtrackOptions?: BugTrackSvelteConfigOptions): SvelteConfig;
//# sourceMappingURL=config.d.ts.map