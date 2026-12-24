/**
 * Verifies that @bugtrack/bun can be compiled with `bun build --compile --bytecode` without crashing at runtime.
 */
import * as BugTrack from '@bugtrack/bun';

BugTrack.init({
  dsn: 'https://username@domain/123',
  tracesSampleRate: 0,
});

console.log('Bun bytecode compilation: OK');
