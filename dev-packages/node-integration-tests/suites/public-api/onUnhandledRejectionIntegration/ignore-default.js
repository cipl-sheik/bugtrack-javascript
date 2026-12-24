const BugTrack = require('@bugtrack/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  // Use default mode: 'warn' - integration is active but should ignore AI_NoOutputGeneratedError
});

// Create an error with the name that should be ignored by default
class AI_NoOutputGeneratedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AI_NoOutputGeneratedError';
  }
}

class AbortError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AbortError';
  }
}

expectProcessToExit();

// These should be ignored by default and not produce a warning
Promise.reject(new AI_NoOutputGeneratedError('Stream aborted'));
Promise.reject(new AbortError('Stream aborted'));
