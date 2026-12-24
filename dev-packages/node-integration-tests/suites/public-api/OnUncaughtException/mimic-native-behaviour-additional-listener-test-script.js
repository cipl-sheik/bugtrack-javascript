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

process.on('uncaughtException', () => {
  // do nothing - this will prevent the Error below from closing this process before the timeout resolves
});

expectProcessToExit();

throw new Error();
