import * as BugTrack from '@bugtrack/node';
import { longWork } from './long-work.js';

setTimeout(() => {
  process.exit();
}, 10000);

function neverResolve() {
  return new Promise(() => {
    //
  });
}

const fns = [
  neverResolve,
  neverResolve,
  neverResolve,
  neverResolve,
  neverResolve,
  longWork, // [5]
  neverResolve,
  neverResolve,
  neverResolve,
  neverResolve,
];

BugTrack.getGlobalScope().setUser({ email: 'something@gmail.com' });

setTimeout(() => {
  for (let id = 0; id < 10; id++) {
    BugTrack.withIsolationScope(async () => {
      // eslint-disable-next-line no-console
      console.log(`Starting task ${id}`);
      BugTrack.setUser({ id });

      await fns[id]();
    });
  }
}, 1000);
