import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import http2 from 'http2';

BugTrack.init({ dsn: process.env.BUGTRACK_DSN });

const server = http2.createServer((request, response) => {
  if (request.url === '/dsn') {
    response.end(process.env.BUGTRACK_DSN);
    return;
  }

  // The test's last request, so the runner only stops the scenario after every check.
  if (request.url === '/done') {
    BugTrack.captureMessage('done');
    response.end('ok');
    return;
  }

  if (!BugTrack.handleTunnelRequestIfMatched(request, response)) {
    response.end('app');
  }
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
