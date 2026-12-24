BugTrack.logger.trace('test trace');
BugTrack.logger.debug('test debug');
BugTrack.logger.info('test info');
BugTrack.logger.warn('test warn');
BugTrack.logger.error('test error');
BugTrack.logger.fatal('test fatal');

const formattedMessage = (message, stringArg, boolArg, numberArg) => {
  return BugTrack.logger.fmt`test ${message} ${stringArg} ${boolArg} ${numberArg}`;
};

BugTrack.logger.trace(formattedMessage('trace', 'stringArg', false, 123));
BugTrack.logger.debug(formattedMessage('debug', 'stringArg', false, 123));
BugTrack.logger.info(formattedMessage('info', 'stringArg', false, 123));
BugTrack.logger.warn(formattedMessage('warn', 'stringArg', false, 123));
BugTrack.logger.error(formattedMessage('error', 'stringArg', false, 123));
BugTrack.logger.fatal(formattedMessage('fatal', 'stringArg', false, 123));

BugTrack.flush();
