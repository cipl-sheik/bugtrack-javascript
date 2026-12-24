import * as BugTrack from '@bugtrack/node';
import * as http from 'http';

// Another SDK in this process (e.g. the Next.js Edge Runtime SDK) sends to BugTrack without suppressing our tracing
const bugtrackUrl = `${process.env.SERVER_URL}/api/1337/envelope/?bugtrack_version=7&bugtrack_key=public&bugtrack_client=other`;

BugTrack.startSpan({ name: 'test_span' }, async () => {
  await makeHttpRequest(bugtrackUrl);
  await makeHttpRequest(`${process.env.SERVER_URL}/api/v0`);
});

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
