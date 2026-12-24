import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
export declare const VIRTUAL_RELEASE_FILE = "\0bugtrack-sveltekit-release";
type ReleaseInjectionOptions = {
    release: string;
    getKitConfig: () => Promise<ResolvedKitConfig>;
    debug?: boolean;
};
/**
 * Gives the release to the SDKs without putting it into content-hashed client chunks: the server gets
 * it via its hooks files, and `bugtrackHandle` writes it into the `<head>` of each page it renders, where
 * the client SDK reads it.
 *
 * If the server hooks don't use `bugtrackHandle`, no page would carry the release, so the client hooks
 * file gets it at build time instead, as the bundler plugin would.
 */
export declare function makeReleaseInjectionPlugin(options: ReleaseInjectionOptions): Plugin;
export {};
//# sourceMappingURL=injectRelease.d.ts.map