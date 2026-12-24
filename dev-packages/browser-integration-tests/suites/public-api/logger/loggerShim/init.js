import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});

// These should not actually work, but still not error out
BugTrack.logger.trace('test trace');
BugTrack.logger.debug('test debug');
BugTrack.logger.info('test info');
BugTrack.logger.warn('test warn');
BugTrack.logger.error('test error');
BugTrack.logger.fatal('test fatal');
const testVar = 'test';
BugTrack.logger.info(BugTrack.logger.fmt`formatted ${testVar}`);
