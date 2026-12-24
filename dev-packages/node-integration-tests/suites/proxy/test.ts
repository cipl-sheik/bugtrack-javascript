import { afterAll, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../utils/runner';

afterAll(() => {
  cleanupChildProcesses();
});

test('proxies bugtrack requests', async () => {
  await createRunner(__dirname, 'basic.js')
    .withMockBugTrackServer()
    .expect({
      event: {
        message: 'Hello, via proxy!',
      },
    })
    .start()
    .completed();
});
