// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BugTrackMetaArgs<MetaFN extends (...args: any[]) => any> = Parameters<MetaFN>[0] & {
  data: {
    bugtrackTrace: string;
    bugtrackBaggage: string;
  };
};
