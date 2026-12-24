import * as BugTrack from '@bugtrack/node';
import { consola } from 'consola';

async function run() {
  // Set consola level to capture all logs including debug, trace, and verbose
  consola.level = Number.POSITIVE_INFINITY;

  // Create a BugTrack reporter for consola
  const bugtrackReporter = BugTrack.createConsolaReporter();

  // Add the reporter to consola
  consola.addReporter(bugtrackReporter);

  // Test basic logging with different types
  consola.info('Test info message');
  consola.error('Test error message');
  consola.warn('Test warn message');

  // Test different consola log types
  consola.success('Test success message');
  consola.fail('Test fail message');
  consola.ready('Test ready message');
  consola.start('Test start message');
  consola.box('Test box message');
  consola.verbose('Test verbose message');
  consola.debug('Test debug message');
  consola.trace('Test trace message');
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
