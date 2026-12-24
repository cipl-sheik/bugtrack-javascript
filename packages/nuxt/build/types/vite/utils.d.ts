import type { Nuxt, ResolvedNuxtTemplate } from '@nuxt/schema';
import type { VercelCron } from '@bugtrack/bundler-plugins/core';
import type { BugTrackNuxtModuleOptions } from '../common/types';
import type { Nitro } from 'nitropack';
import type { InputPluginOption } from 'rollup';
declare const SERVER_API_VARIANTS: {
    readonly nitro2: 'nitro2';
    readonly nitro3: 'nitro3';
    readonly nuxt: 'nuxt';
};
/** The upstream server API the host runs. `nuxt` means the host runs no Nitro, for example the Vite server. */
export type ServerApi = keyof typeof SERVER_API_VARIANTS;
/**
 * Resolves the server API of the current Nuxt host. Call it once in the module setup and pass the result on.
 */
export declare function resolveServerApi(): ServerApi;
/**
 *  Find the default SDK init file for the given type (client or server).
 */
export declare function findDefaultSdkInitFile(type: 'server' | 'client', nuxt?: Nuxt, options?: BugTrackNuxtModuleOptions): Promise<string | undefined>;
/**
 * Find the `bugtrack.cloudflare.config` file, whose default export returns the options of `@bugtrack/cloudflare`.
 */
export declare function findCloudflareOptionsFile(nuxt?: Nuxt, options?: BugTrackNuxtModuleOptions): Promise<string | undefined>;
export declare const SERVER_CONFIG_FILENAME = "bugtrack.server.config";
/** Whether a resolved Nitro preset targets Cloudflare (workerd). Nitro normalizes preset names, so any `cloudflare*` spelling matches. */
export declare function isCloudflarePreset(preset: string | undefined): boolean;
/** Builds the value for `node --import`. Node reads it as a URL, so it needs forward slashes on Windows too. */
export declare function toImportSpecifier(fromDir: string, filePath: string): string;
/**
 *  Extracts the filename from a node command with a path.
 */
export declare function getFilenameFromNodeStartCommand(nodeCommand: string): string | null;
export declare const BUGTRACK_WRAPPED_ENTRY = "?bugtrack-query-wrapped-entry";
export declare const BUGTRACK_WRAPPED_FUNCTIONS = "?bugtrack-query-wrapped-functions=";
export declare const BUGTRACK_REEXPORTED_FUNCTIONS = "?bugtrack-query-reexported-functions=";
export declare const QUERY_END_INDICATOR = "BUGTRACK-QUERY-END";
/**
 * Strips the BugTrack query part from a path.
 * Example: example/path?bugtrack-query-wrapped-entry?bugtrack-query-functions-reexport=foo,BUGTRACK-QUERY-END -> /example/path
 *
 * Only exported for testing.
 */
export declare function removeBugTrackQueryFromPath(url: string): string;
/**
 * Extracts and sanitizes function re-export and function wrap query parameters from a query string.
 * If it is a default export, it is not considered for re-exporting.
 *
 * Only exported for testing.
 */
export declare function extractFunctionReexportQueryParameters(query: string): {
    wrap: string[];
    reexport: string[];
};
/**
 *  Constructs a comma-separated string with all functions that need to be re-exported later from the server entry.
 *  It uses Rollup's `exportedBindings` to determine the functions to re-export. Functions which should be wrapped
 *  (e.g. serverless handlers) are wrapped by BugTrack.
 */
export declare function constructWrappedFunctionExportQuery(exportedBindings: Record<string, string[]> | null, entrypointWrappedFunctions: string[], debug?: boolean): string;
/**
 * Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
 */
export declare function constructFunctionReExport(pathWithQuery: string, entryId: string): string;
/**
 * `load()` emits `file://` specifiers because Node's ESM loader rejects bare Windows
 * paths (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), but Rollup's resolver only understands
 * filesystem paths. Returns `undefined` for a malformed `file://` URL.
 *
 * Only exported for testing.
 */
export declare function toResolvablePath(source: string): {
    path: string;
    wasFileUrl: boolean;
} | undefined;
/**
 * Nitro v3 bundles every dependency by default, but `@bugtrack/server-runtime-injection` must load
 * from `node_modules`: on Node versions without `Module.registerHooks` it registers its ESM loader
 * hook by file, and that file does not exist next to a bundled copy. Nitro v2 already keeps
 * dependencies external.
 */
export declare function addRuntimeInjectionTraceDep(nuxt: Nuxt, isNitroV3: boolean): void;
/**
 * Generates the module that sets the runtime flags `BugTrack.init` and the server plugins read. Import it
 * before the BugTrack server config: a statement above the config import would not survive import hoisting.
 */
export declare function addRuntimeFlagsTemplate(getPublicFilePaths?: () => string[], getVercelCrons?: () => VercelCron[]): ResolvedNuxtTemplate;
/**
 * Adds a Rollup plugin to the Nitro server build, through the hook that the Nitro version supports.
 */
export declare function addNitroBuildPlugin(nitro: Nitro, createPlugin: () => InputPluginOption): void;
export {};
//# sourceMappingURL=utils.d.ts.map