import type { InputPluginOption } from 'rollup';
/** THIS FILE IS AN UTILITY FOR NITRO-BASED PACKAGES AND SHOULD BE KEPT IN SYNC IN NUXT, SOLIDSTART, ETC. */
export declare const BUGTRACK_WRAPPED_ENTRY = "?bugtrack-query-wrapped-entry";
export declare const BUGTRACK_WRAPPED_FUNCTIONS = "?bugtrack-query-wrapped-functions=";
export declare const BUGTRACK_REEXPORTED_FUNCTIONS = "?bugtrack-query-reexported-functions=";
export declare const QUERY_END_INDICATOR = "BUGTRACK-QUERY-END";
/**
 * `load()` emits `file://` specifiers because Node's ESM loader rejects bare Windows
 * paths (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), but Rollup's resolver only understands
 * filesystem paths. Returns `undefined` for a malformed `file://` URL.
 *
 * **Only exported for testing**
 */
export declare function toResolvablePath(source: string): {
    path: string;
    wasFileUrl: boolean;
} | undefined;
export type WrapServerEntryPluginOptions = {
    serverEntrypointFileName: string;
    serverConfigFileName: string;
    resolvedServerConfigPath: string;
    entrypointWrappedFunctions: string[];
    debug?: boolean;
};
/**
 * A Rollup plugin which wraps the server entry with a dynamic `import()`. This makes it possible to initialize BugTrack first
 * by using a regular `import` and load the server after that.
 * This also works with serverless `handler` functions, as it re-exports the `handler`.
 *
 * @param config Configuration options for the Rollup Plugin
 * @param config.serverConfigFileName Name of the BugTrack server config (without file extension). E.g. 'bugtrack.server.config'
 * @param config.serverEntrypointFileName The server entrypoint (with file extension). Usually, this is defined by the Nitro preset and is something like 'node-server.mjs'
 * @param config.resolvedServerConfigPath Resolved path of the BugTrack server config (based on `src` directory)
 * @param config.entryPointWrappedFunctions Exported bindings of the server entry file, which are wrapped as async function. E.g. ['default', 'handler', 'server']
 * @param config.debug Whether debug logs are enabled in the build time environment
 */
export declare function wrapServerEntryWithDynamicImport(config: WrapServerEntryPluginOptions): InputPluginOption;
/**
 * Strips the BugTrack query part from a path.
 * Example: example/path?bugtrack-query-wrapped-entry?bugtrack-query-functions-reexport=foo,BUGTRACK-QUERY-END -> /example/path
 *
 * **Only exported for testing**
 */
export declare function removeBugTrackQueryFromPath(url: string): string;
/**
 * Extracts and sanitizes function re-export and function wrap query parameters from a query string.
 * If it is a default export, it is not considered for re-exporting.
 *
 * **Only exported for testing**
 */
export declare function extractFunctionReexportQueryParameters(query: string): {
    wrap: string[];
    reexport: string[];
};
/**
 *  Constructs a comma-separated string with all functions that need to be re-exported later from the server entry.
 *  It uses Rollup's `exportedBindings` to determine the functions to re-export. Functions which should be wrapped
 *  (e.g. serverless handlers) are wrapped by BugTrack.
 *
 *  **Only exported for testing**
 */
export declare function constructWrappedFunctionExportQuery(exportedBindings: Record<string, string[]> | null, entrypointWrappedFunctions: string[], debug?: boolean): string;
/**
 * Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
 *
 * **Only exported for testing**
 */
export declare function constructFunctionReExport(pathWithQuery: string, entryId: string): string;
//# sourceMappingURL=wrapServerEntryWithDynamicImport.d.ts.map