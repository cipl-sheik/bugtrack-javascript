import * as BugTrack from '@bugtrack/react-router/cloudflare';
import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter, type HandleErrorFunction } from 'react-router';

export default BugTrack.createBugTrackHandleRequest({
  renderToReadableStream,
  ServerRouter,
  getNonce: () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))),
});

export const handleError: HandleErrorFunction = BugTrack.createBugTrackHandleError({ logErrors: true });

export const instrumentations = [BugTrack.createBugTrackServerInstrumentation()];
