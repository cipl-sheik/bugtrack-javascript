/**
 * Makes `toString()` of functions wrapped by BugTrack return the source of the original function, so code that
 * inspects functions keeps working.
 *
 * ```js
 * BugTrack.init({
 *   integrations: [
 *     functionToStringIntegration(),
 *   ],
 * });
 * ```
 */
export declare const functionToStringIntegration: () => import("..").Integration & {
    name: "FunctionToString";
};
//# sourceMappingURL=functiontostring.d.ts.map