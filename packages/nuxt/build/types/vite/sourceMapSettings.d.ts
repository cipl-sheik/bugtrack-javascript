import type { BugTrackNuxtModuleOptions } from '../common/types';
/** A valid source map setting */
export type SourceMapSetting = boolean | 'hidden' | 'inline';
/** Returns the Nuxt source map setting that applies to the given runtime. */
export declare function extractNuxtSourceMapSetting(nuxt: {
    options: {
        sourcemap?: SourceMapSetting | {
            server?: SourceMapSetting;
            client?: SourceMapSetting;
        };
    };
}, runtime: 'client' | 'server' | undefined): SourceMapSetting | undefined;
/**
 * Validates that source map settings are consistent between Nuxt and Vite/Nitro configurations.
 * Logs a warning if conflicting settings are detected.
 */
export declare function validateDifferentSourceMapSettings({ nuxtSettingKey, nuxtSettingValue, otherSettingKey, otherSettingValue, }: {
    nuxtSettingKey: string;
    nuxtSettingValue?: SourceMapSetting;
    otherSettingKey: string;
    otherSettingValue?: SourceMapSetting;
}): void;
/**
 * Whether BugTrack turns source maps on that the user did not set: when it uploads them, or when
 * `sourcemaps.delete: false` keeps them for a manual upload.
 */
export declare function bugtrackEnablesSourceMaps(moduleOptions: BugTrackNuxtModuleOptions): boolean;
/** Logs that the user's source map setting is kept. */
export declare function logKeepEnabledSourceMapSetting(bugtrackNuxtModuleOptions: BugTrackNuxtModuleOptions, settingKey: string, settingValue: string): void;
/** Warns that the user turned source maps off. */
export declare function warnExplicitlyDisabledSourceMap(settingKey: string, isDebug: boolean | undefined): void;
/** Logs that BugTrack turned source maps on. */
export declare function logBugTrackEnablesSourceMap(settingKey: string, settingValue: string): void;
//# sourceMappingURL=sourceMapSettings.d.ts.map