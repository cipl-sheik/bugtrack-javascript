import { type InternalGlobal } from '@bugtrack/core';
import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
export type GlobalBugTrackValues = {
    __bugtrack_sveltekit_output_dir?: string;
    /** The release `bugtrackHandle` adds to the pages it renders */
    __bugtrack_sveltekit_release?: string;
    BUGTRACK_RELEASE?: {
        id?: string;
    };
    /** The JSON of the cron jobs in `vercel.json`, read by `vercelCronsIntegration` */
    _bugtrackVercelCronsConfig?: string;
};
/**
 * Extend the `global` type with custom properties that are
 * injected by the SvelteKit SDK at build time.
 * @see packages/sveltekit/src/vite/sourcemaps.ts
 */
export type GlobalWithBugTrackValues = InternalGlobal & GlobalBugTrackValues;
export declare const VIRTUAL_GLOBAL_VALUES_FILE = "\0bugtrack-inject-global-values-file";
/**
 * @returns code that injects @param globalBugTrackValues into the global object.
 */
export declare function getGlobalValueInjectionCode(globalBugTrackValues: GlobalBugTrackValues): string;
type GlobalValuesInjectionOptions = {
    getKitConfig: () => Promise<ResolvedKitConfig>;
    getAdapterOutputDir?: () => Promise<string>;
    vercelCronsJson?: string;
    debug?: boolean;
};
/**
 * Injects SvelteKit app configuration values into the server's global object
 * so that the SDK can pick up the information at runtime.
 */
export declare function makeGlobalValuesInjectionPlugin(options: GlobalValuesInjectionOptions): Plugin;
export {};
//# sourceMappingURL=injectGlobalValues.d.ts.map