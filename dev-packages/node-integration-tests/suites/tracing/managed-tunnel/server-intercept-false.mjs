import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import http from 'http';

const server = http.createServer((request, response) => {
  // Middleware that tags the request's user, run here on the tunnel request the app answers itself.
  if (request.method === 'POST') {
    BugTrack.setUser({ id: 'tunnel-user' });
    response.end('app');
    return;
  }

  BugTrack.captureException(new Error('after tunnel'));
  response.end('app');
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
