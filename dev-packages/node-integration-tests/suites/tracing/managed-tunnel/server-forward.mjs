import * as BugTrack from '@bugtrack/node';
import { sendPortToRunner } from '@bugtrack-internal/node-integration-tests';
import http from 'http';

const server = http.createServer((request, response) => {
  if (!BugTrack.handleTunnelRequestIfMatched(request, response)) {
    response.end('app');
  }
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
