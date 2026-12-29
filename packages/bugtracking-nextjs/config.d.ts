import type { BugTrackBuildOptions } from '@bugtrack/nextjs/config';

export type { BugTrackBuildOptions };

/**
 * Adds BugTrack to your Next.js build, so that errors from pages, route handlers, server components and middleware
 * are reported. Wrap the config you export from `next.config.(js|mjs|ts)`.
 *
 * Source maps are only uploaded when you pass an `authToken`.
 *
 * @example
 * export default withBugTrackConfig(nextConfig);
 */
export declare function withBugTrackConfig<C>(nextConfig?: C, options?: BugTrackBuildOptions): C;
