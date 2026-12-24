import * as BugTrack from '@bugtrack/node';

async function run() {
  await BugTrack.startSpan({ name: 'GET /checkout' }, async () => {
    await fetch(`${process.env.SERVER_URL}/price`).then(res => res.text());
  });
  await BugTrack.flush();
}

run();
