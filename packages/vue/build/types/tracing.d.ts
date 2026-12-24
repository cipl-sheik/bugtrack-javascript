import type { Span } from '@bugtrack/core';
import type { TracingOptions, ViewModel, Vue } from './types';
export type Mixins = Parameters<Vue['mixin']>[0];
export interface VueBugTrack extends ViewModel {
    readonly $root: VueBugTrack;
    $_bugtrackComponentSpans?: {
        [key: string]: Span | undefined;
    };
    $_bugtrackRootComponentSpan?: Span;
    $_bugtrackRootComponentSpanTimer?: ReturnType<typeof setTimeout>;
    $_bugtrackRootComponentSpanActivity?: number;
}
/** Find if the current component exists in the provided `TracingOptions.trackComponents` array option. */
export declare function findTrackComponent(trackComponents: string[], formattedName: string): boolean;
export declare const createTracingMixins: (options?: Partial<TracingOptions>) => Mixins;
//# sourceMappingURL=tracing.d.ts.map