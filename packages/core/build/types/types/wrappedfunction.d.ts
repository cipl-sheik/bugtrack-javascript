/**
 * A function that is possibly wrapped by BugTrack.
 */
export type WrappedFunction<T extends Function = Function> = T & {
    __bugtrack_wrapped__?: WrappedFunction<T>;
    __bugtrack_original__?: T;
};
//# sourceMappingURL=wrappedfunction.d.ts.map