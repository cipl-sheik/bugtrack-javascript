import * as BugTrack from '@bugtrack/node';
import pino from 'pino-next';

const logger = pino({ name: 'myapp' });

BugTrack.withIsolationScope(() => {
  BugTrack.startSpan({ name: 'startup' }, () => {
    logger.info({ user: 'user-id', something: { more: 3, complex: 'nope' } }, 'hello world');
  });
});

setTimeout(() => {
  BugTrack.withIsolationScope(() => {
    BugTrack.startSpan({ name: 'later' }, () => {
      logger.error(new Error('oh no'));
    });
  });
});
