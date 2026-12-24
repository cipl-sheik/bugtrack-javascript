import * as BugTrack from '@bugtrack/node';
import http from 'node:http';

function captureForUser(request) {
  const user = request.headers['x-user'];
  if (user) {
    BugTrack.setUser({ id: user });
  }
  BugTrack.captureException(new Error(`${request.url} ${user || 'anonymous'}`));
}

const server = http.createServer((request, response) => {
  BugTrack.setTag('server_span_id', BugTrack.getActiveSpan()?.spanContext().spanId);

  if (request.url === '/response-finish') {
    response.on('finish', () => captureForUser(request));
  }

  request.on('data', () => {});
  request.on('end', () => {
    if (request.url === '/request-end') {
      captureForUser(request);
    }
    response.end();
  });
});

function post(path, headers) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      { port: server.address().port, path, method: 'POST', headers, agent: false },
      response => {
        response.resume();
        response.on('end', resolve);
      },
    );
    request.on('error', reject);
    request.end('body');
  });
}

server.listen(0, async () => {
  for (const path of ['/request-end', '/response-finish']) {
    for (const headers of [{ 'x-user': 'alice' }, {}]) {
      await post(path, headers);
      // Keeps the events in request order.
      await BugTrack.flush();
    }
  }
  server.close();
});
