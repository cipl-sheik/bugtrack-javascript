import * as BugTrack from '@bugtrack/node';
import gql from 'graphql-tag';

async function run() {
  const { createApolloServer } = await import('./apollo-server.mjs');
  const server = createApolloServer();

  await BugTrack.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async () => {
      // Inline string literal (not a variable) so we can assert it gets redacted out of `graphql.source`.
      await server.executeOperation({
        query: gql`
          mutation {
            login(email: "secret@example.com")
          }
        `,
      });

      await server.stop();
    },
  );
}

run();
