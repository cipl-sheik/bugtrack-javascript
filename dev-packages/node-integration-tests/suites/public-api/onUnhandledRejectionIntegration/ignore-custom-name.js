const BugTrack = require('@bugtrack/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.onUnhandledRejectionIntegration({
      // Use default mode: 'warn' - integration is active but should ignore CustomIgnoredError
      ignore: [{ name: 'CustomIgnoredError' }],
    }),
  ],
});

// Create a custom error that should be ignored
class CustomIgnoredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CustomIgnoredError';
  }
}

expectProcessToExit();

// This should be ignored by the custom ignore matcher and not produce a warning
Promise.reject(new CustomIgnoredError('This error should be ignored'));
