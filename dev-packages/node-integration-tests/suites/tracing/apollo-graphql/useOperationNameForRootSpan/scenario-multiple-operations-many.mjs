import * as BugTrack from '@bugtrack/node';

async function run() {
  const { createApolloServer } = await import('../../apollo-server.mjs');
  const server = createApolloServer();

  await BugTrack.startSpan({ name: 'test span name' }, async () => {
    for (let i = 1; i < 10; i++) {
      // Ref: https://www.apollographql.com/docs/apollo-server/testing/testing/#testing-using-executeoperation
      await server.executeOperation({
        query: `query GetHello${i} {hello}`,
      });
    }

    await server.stop();
  });
}

run();
