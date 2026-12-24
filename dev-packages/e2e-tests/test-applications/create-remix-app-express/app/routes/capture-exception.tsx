import * as BugTrack from '@bugtrack/remix';

export default function CaptureException() {
  BugTrack.captureException(new Error('BugTrack Manually Captured Error'));

  return <div />;
}
