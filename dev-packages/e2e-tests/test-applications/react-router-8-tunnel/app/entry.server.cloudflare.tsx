import { captureException } from '@bugtrack/cloudflare';
import * as BugTrack from '@bugtrack/react-router/cloudflare';
import { renderToReadableStream } from 'react-dom/server';
import { type HandleErrorFunction, ServerRouter } from 'react-router';

export default BugTrack.createBugTrackHandleRequest({ renderToReadableStream, ServerRouter });

export const handleError: HandleErrorFunction = error => {
  captureException(error, { mechanism: { type: 'react-router', handled: false } });
};
