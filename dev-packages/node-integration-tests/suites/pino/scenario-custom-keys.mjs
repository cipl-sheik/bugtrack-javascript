import * as BugTrack from '@bugtrack/node';
import pino from 'pino';

const logger = pino({
  name: 'myapp',
  messageKey: 'message', // Custom key instead of 'msg'
  errorKey: 'error', // Custom key instead of 'err'
});

BugTrack.withIsolationScope(() => {
  BugTrack.startSpan({ name: 'custom-keys-test' }, () => {
    logger.info({ user: 'user-123', action: 'custom-key-test' }, 'Custom message key');
  });
});

setTimeout(() => {
  BugTrack.withIsolationScope(() => {
    BugTrack.startSpan({ name: 'error-custom-key' }, () => {
      logger.error(new Error('Custom error key'));
    });
  });
});
