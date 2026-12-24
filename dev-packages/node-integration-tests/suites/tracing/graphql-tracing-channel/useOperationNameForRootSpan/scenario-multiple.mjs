import * as BugTrack from '@bugtrack/node';
import { GraphQLObjectType, GraphQLSchema, GraphQLString, graphql } from 'graphql';

const schema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: 'Query',
    fields: {
      hello: { type: GraphQLString, resolve: () => 'world' },
      world: { type: GraphQLString, resolve: () => 'hello' },
    },
  }),
});

async function run() {
  await new Promise(resolve => setTimeout(resolve, 100));

  await BugTrack.startSpan({ name: 'Test Transaction', op: 'transaction' }, async () => {
    await graphql({ schema, source: 'query GetWorld { world }' });
    await graphql({ schema, source: 'query GetHello { hello }' });
  });
}

run();
