import * as BugTrack from '@bugtrack/node';
import { consola } from 'consola';

async function run() {
  // Set consola level to capture all logs including debug and trace
  consola.level = 5;

  // Create a BugTrack reporter for consola
  const bugtrackReporter = BugTrack.createConsolaReporter();

  // Add the reporter to consola
  consola.addReporter(bugtrackReporter);

  // Test with arguments formatting
  consola.info('Message with args:', 'hello', 123, { key: 'value' }, [1, 2, 3]);
  consola.log({
    type: 'debug',
    message: 'Debug message',
    userId: 12345,
    sessionId: 'abc-123-def',
    customData: { nested: 'value', count: 42 },
  });
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
