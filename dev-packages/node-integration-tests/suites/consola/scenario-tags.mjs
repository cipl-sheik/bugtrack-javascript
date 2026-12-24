import * as BugTrack from '@bugtrack/node';
import { consola } from 'consola';

async function run() {
  // Set consola level to capture all logs including debug and trace
  consola.level = 5;

  // Create a BugTrack reporter for consola
  const bugtrackReporter = BugTrack.createConsolaReporter();

  // Add the reporter to consola
  consola.addReporter(bugtrackReporter);

  // Test with scoped logger (tags)
  const taggedLogger = consola.withTag('api');
  taggedLogger.info('Tagged info message');
  taggedLogger.error('Tagged error message');
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
