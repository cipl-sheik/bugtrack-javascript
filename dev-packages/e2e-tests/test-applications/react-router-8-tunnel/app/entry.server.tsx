import { createReadableStreamFromReadable } from '@react-router/node';
import * as BugTrack from '@bugtrack/react-router';
import { renderToPipeableStream } from 'react-dom/server';
import { ServerRouter } from 'react-router';

export default BugTrack.createBugTrackHandleRequest({
  ServerRouter,
  renderToPipeableStream,
  createReadableStreamFromReadable,
});

export const handleError = BugTrack.createBugTrackHandleError({ logErrors: false });
