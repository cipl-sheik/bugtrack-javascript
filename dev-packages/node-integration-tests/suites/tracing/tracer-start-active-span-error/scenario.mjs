import * as BugTrack from '@bugtrack/node';

const tracer = BugTrack.getClient().tracer;

async function run() {
  await tracer.startActiveSpan('test span name', async span => {
    try {
      throw new Error('Test error from tracer.startActiveSpan');
    } finally {
      span.end();
    }
  });
}

run();
