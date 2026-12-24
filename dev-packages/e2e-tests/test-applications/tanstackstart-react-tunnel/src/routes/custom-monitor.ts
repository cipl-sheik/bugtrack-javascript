import * as BugTrack from '@bugtrack/tanstackstart-react';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/custom-monitor')({
  server: BugTrack.createBugTrackTunnelRoute({ allowedDsns: ['http://public@localhost:3031/1337'] }),
});
