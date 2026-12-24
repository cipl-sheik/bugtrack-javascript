import * as BugTrack from '@bugtrack/node';
import * as http from 'http';

function makeHttpRequest(url) {
  return new Promise(resolve => {
    http
      .request(url, httpRes => {
        httpRes.on('data', () => {
          // we don't care about data
        });
        httpRes.on('end', () => {
          resolve();
        });
      })
      .end();
  });
}

BugTrack.startSpan({ name: 'outer' }, async () => {
  await makeHttpRequest(`${process.env.SERVER_URL}/api/v1`);
});
