import * as BugTrack from '@bugtrack/node';

export function captureException(i: number): void {
  BugTrack.captureException(new Error(`error in loop ${i}`));
}
