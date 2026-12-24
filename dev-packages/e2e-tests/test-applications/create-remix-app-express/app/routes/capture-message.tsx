import * as BugTrack from '@bugtrack/remix';

export default function CaptureMessage() {
  BugTrack.captureMessage('BugTrack Manually Captured Message');

  return <div />;
}
