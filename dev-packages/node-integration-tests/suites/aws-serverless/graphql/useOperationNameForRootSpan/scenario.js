const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const BugTrack = require('@bugtrack/aws-serverless');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  integrations: [BugTrack.graphqlIntegration({ useOperationNameForRootSpan: true })],
  transport: loggingTransport,
});

async function run() {
  const apolloServer = require('./apollo-server')();

  await BugTrack.startSpan({ name: 'Test Transaction' }, async () => {
    // Ref: https://www.apollographql.com/docs/apollo-server/testing/testing/#testing-using-executeoperation
    await apolloServer.executeOperation({
      query: 'query GetHello {hello}',
    });

    await apolloServer.stop();
  });
}

run();
