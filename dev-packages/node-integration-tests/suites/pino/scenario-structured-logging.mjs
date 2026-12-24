import * as BugTrack from '@bugtrack/node';
import pino from 'pino';

const logger = pino({ name: 'myapp' });

BugTrack.withIsolationScope(() => {
  BugTrack.startSpan({ name: 'startup' }, () => {
    // Omitting the message string and using the msg field instead
    logger.info({ msg: 'test-msg' });
    logger.info({ msg: 'test-msg-2', userId: 'user-123', action: 'login' });
    logger.info('test-string');
  });
});
