const BugTrack = require('@bugtrack/node');
const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const { waitForLocalVariables } = require('./wait-for-local-variables');

const externalFunctionFile = require.resolve('./node_modules/out-of-app-function.js');

const { out_of_app_function } = require(externalFunctionFile);

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
  includeLocalVariables: true,
  integrations: [
    BugTrack.localVariablesIntegration({
      includeOutOfAppFrames: true,
    }),
  ],
});

function in_app_function() {
  const inAppVar = 'in app value';
  out_of_app_function(`${inAppVar} modified value`);
}

void (async () => {
  await waitForLocalVariables();

  try {
    in_app_function();
  } catch (e) {
    BugTrack.captureException(e);
    await BugTrack.flush();
  }
})();
