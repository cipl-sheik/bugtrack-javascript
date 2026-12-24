/**
 * A function that is possibly wrapped by BugTrack.
 */
// eslint-disable-next-line @typescript-eslint/ban-types
export type WrappedFunction<T extends Function = Function> = T & {
  __bugtrack_wrapped__?: WrappedFunction<T>;
  __bugtrack_original__?: T;
};
