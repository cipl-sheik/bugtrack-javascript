import type { GenerationFunctionContext } from '../common/types';
/**
 * Wraps a generation function (e.g. generateMetadata) with BugTrack error instrumentation.
 */
export declare function wrapGenerationFunctionWithBugTrack<F extends (...args: any[]) => any>(generationFunction: F, context: GenerationFunctionContext): F;
//# sourceMappingURL=wrapGenerationFunctionWithBugTrack.d.ts.map