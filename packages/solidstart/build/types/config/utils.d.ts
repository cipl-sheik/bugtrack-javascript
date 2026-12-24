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
 * Constructs a code snippet with function reexports (can be used in Rollup plugins as a return value for `load()`)
 */
export declare function constructFunctionReExport(pathWithQuery: string, entryId: string): string;
//# sourceMappingURL=utils.d.ts.map