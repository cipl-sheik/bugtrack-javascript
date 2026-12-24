/**
 * Redirects the Lambda runtime to a BugTrack handler shim by rewriting the `_HANDLER`
 * environment variable. The runtime reads `_HANDLER` only after all `--import`/`--require`
 * preloads (and thus `BugTrack.init()`) have run, so it loads the shim instead of the user's
 * handler. The shim (`run-lambda-handler.mjs`) then loads the module referenced by
 * `BUGTRACK_ORIGINAL_HANDLER`, wraps the user's handler and exports the wrapped version.
 *
 * Because the shim wraps the handler *value* (whatever the export resolves to), this also
 * covers handlers that are re-exported, wrapped (e.g. middy), bundled, or streaming.
 */
export declare function redirectLambdaHandler(): void;
/**
 * Traces AWS Lambda invocations and captures their errors.
 */
export declare const awsLambdaIntegration: () => import("@bugtrack/core").Integration & {
    name: "AwsLambda";
};
//# sourceMappingURL=awslambda.d.ts.map