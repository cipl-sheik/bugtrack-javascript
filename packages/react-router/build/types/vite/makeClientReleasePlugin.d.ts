import type { Plugin } from 'vite';
import type { BugTrackReactRouterBuildOptions } from './types';
/**
 * The release that the server puts in the HTML documents for the browser SDK. `undefined` when the user turned off
 * release injection, or when there is no release.
 */
export declare function getClientRelease(options: BugTrackReactRouterBuildOptions): string | undefined;
/**
 * Has the server build put the release in a meta tag of every HTML document it renders, so the release does not have
 * to be in the content-hashed client chunks. The bundler plugin injects the release into no chunk, so the server build
 * also sets `BUGTRACK_RELEASE` itself.
 */
export declare function makeClientReleasePlugin(release: string): Plugin;
//# sourceMappingURL=makeClientReleasePlugin.d.ts.map