const BugTrack = require('@bugtrack/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.onUncaughtExceptionIntegration({
      exitEvenIfOtherHandlersAreRegistered: false,
    }),
  ],
});

expectProcessToExit();

throw new Error();
