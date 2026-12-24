import * as BugTrack from '@bugtrack/node';

async function run() {
  // Wrap in span that is not sampled
  await BugTrack.startSpan({ name: 'outer' }, async () => {
    await fetch(`${process.env.SERVER_URL}/api/v1`).then(res => res.text());
  });
}

run();
