const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const { waitForLocalVariables } = require('./wait-for-local-variables');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  includeLocalVariables: true,
  transport: loggingTransport,
});

process.on('uncaughtException', () => {
  // do nothing - this will prevent the Error below from closing this process
});

// Testing GraphQL resolver: https://github.com/bugtrack/bugtrack-javascript/issues/16701
const resolvers = {
  Query: {
    testBugTrack: args => {
      try {
        args.foo.map(x => x);
        return true;
      } catch (error) {
        BugTrack.captureException(error);
        return false;
      }
    },
  },
};

function regularFunction() {
  resolvers.Query.testBugTrack({ foo: undefined });
}

void (async () => {
  await waitForLocalVariables();

  regularFunction();
})();
