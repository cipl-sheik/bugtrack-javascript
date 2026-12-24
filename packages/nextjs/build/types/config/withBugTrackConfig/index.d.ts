import type { BugTrackBuildOptions } from '../types';
import { DEFAULT_SERVER_EXTERNAL_PACKAGES } from './constants';
export { DEFAULT_SERVER_EXTERNAL_PACKAGES };
/**
 * Wraps a user's Next.js config and applies BugTrack build-time behavior (instrumentation + sourcemap upload).
 *
 * Supports both object and function Next.js configs.
 *
 * @param nextConfig - The user's exported Next.js config
 * @param bugtrackBuildOptions - Options to configure BugTrack's build-time behavior
 * @returns The wrapped Next.js config (same shape as the input)
 */
export declare function withBugTrackConfig<C>(nextConfig?: C, bugtrackBuildOptions?: BugTrackBuildOptions): C;
//# sourceMappingURL=index.d.ts.map