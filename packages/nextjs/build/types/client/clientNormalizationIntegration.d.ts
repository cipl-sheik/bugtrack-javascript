/**
 * Normalizes the stack frame paths of client-side errors, so they match your uploaded source maps.
 */
export declare const nextjsClientStackFrameNormalizationIntegration: (args_0: {
    assetPrefix?: string;
    basePath?: string;
    rewriteFramesAssetPrefixPath: string;
    experimentalThirdPartyOriginStackFrames: boolean;
}) => import("@bugtrack/core").Integration & {
    name: string;
};
//# sourceMappingURL=clientNormalizationIntegration.d.ts.map