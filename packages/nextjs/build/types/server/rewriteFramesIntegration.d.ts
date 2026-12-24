import type { StackFrame } from '@bugtrack/core';
type StackFrameIteratee = (frame: StackFrame) => StackFrame;
interface RewriteFramesOptions {
    root?: string;
    prefix?: string;
    iteratee?: StackFrameIteratee;
}
export declare const customRewriteFramesIntegration: (options?: RewriteFramesOptions) => {
    name: string;
} | (import("@bugtrack/core").Integration & {
    name: "RewriteFrames";
});
/**
 * Rewrites server stack frame paths, so they match the source maps the Next.js SDK uploads.
 */
export declare const rewriteFramesIntegration: (options?: RewriteFramesOptions | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
export {};
//# sourceMappingURL=rewriteFramesIntegration.d.ts.map