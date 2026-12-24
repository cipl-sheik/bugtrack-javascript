import type { ComponentTrackingInitOptions, PreprocessorGroup } from './types';
export declare const defaultComponentTrackingOptions: Required<ComponentTrackingInitOptions>;
export declare const FIRST_PASS_COMPONENT_TRACKING_PREPROC_ID = "FIRST_PASS_COMPONENT_TRACKING_PREPROCESSOR";
/**
 * Svelte Preprocessor to inject BugTrack performance monitoring related code
 * into Svelte components.
 */
export declare function componentTrackingPreprocessor(options?: ComponentTrackingInitOptions): PreprocessorGroup;
//# sourceMappingURL=preprocessors.d.ts.map