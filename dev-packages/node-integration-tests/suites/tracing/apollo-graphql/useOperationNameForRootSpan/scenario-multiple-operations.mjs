import * as BugTrack from '@bugtrack/node';

async function run() {
  const { createApolloServer } = await import('../../apollo-server.mjs');
  const server = createApolloServer();

  await BugTrack.startSpan({ name: 'test span name' }, async () => {
    // Ref: https://www.apollographql.com/docs/apollo-server/testing/testing/#testing-using-executeoperation
    await server.executeOperation({
      query: 'query GetWorld {world}',
    });

    await server.executeOperation({
      query: 'query GetHello {hello}',
    });

    await server.stop();
  });
}

run();
