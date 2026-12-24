const { ApolloServer } = require('@apollo/server');
const gql = require('graphql-tag');
const BugTrack = require('@bugtrack/aws-serverless');

module.exports = () => {
  return BugTrack.startSpan({ name: 'Test Server Start' }, () => {
    return new ApolloServer({
      typeDefs: gql`
        type Query {
          hello: String
          world: String
        }
        type Mutation {
          login(email: String): String
        }
      `,
      resolvers: {
        Query: {
          hello: () => {
            return 'Hello!';
          },
          world: () => {
            return 'World!';
          },
        },
        Mutation: {
          login: async (_, { email }) => {
            return `${email}--token`;
          },
        },
      },
      introspection: false,
    });
  });
};
