import type { NextConfigObject, BugTrackBuildOptions } from '../types';
/**
 * Materializes the final Next.js config object with BugTrack's build-time integrations applied.
 *
 * Note: this mutates `incomingUserNextConfigObject` (to apply defaults).
 */
export declare function getFinalConfigObject(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions): NextConfigObject;
//# sourceMappingURL=getFinalConfigObject.d.ts.map