import * as BugTrack from '@bugtrack/node';

async function run() {
  await BugTrack.startSpan({ name: 'test_transaction' }, async () => {
    await fetch(`${process.env.SERVER_URL}/api/v0`);
  });

  await BugTrack.flush();
}

void run();
