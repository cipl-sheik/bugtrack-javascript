import type { CapturedErrorContext } from 'nitropack/types';
/**
 *  Hook that can be added in a Nitro plugin. It captures an error and sends it to BugTrack.
 */
export declare function bugtrackCaptureErrorHook(error: Error, errorContext: CapturedErrorContext): Promise<void>;
//# sourceMappingURL=captureErrorHook.d.ts.map