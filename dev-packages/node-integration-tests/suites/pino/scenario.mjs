import * as BugTrack from '@bugtrack/node';
import pino from 'pino';

const logger = pino({ name: 'myapp' });

const ignoredLogger = pino({ name: 'ignored' });
BugTrack.pinoIntegration.untrackLogger(ignoredLogger);

ignoredLogger.info('this will not be tracked');

// Each operation runs in its own trace, so logs emitted within them carry distinct trace ids.
BugTrack.startNewTrace(() => {
  BugTrack.startSpan({ name: 'startup' }, () => {
    logger.info({ user: 'user-id', something: { more: 3, complex: 'nope' } }, 'hello world');
  });
});

setTimeout(() => {
  BugTrack.startNewTrace(() => {
    BugTrack.startSpan({ name: 'later' }, () => {
      const child = logger.child({ module: 'authentication' });
      child.error(new Error('oh no'));
    });
  });
});
