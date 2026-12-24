import { type GraphQLOptions } from './graphql-dc-subscriber';
/**
 * Adds tracing for GraphQL operations (`graphql` >=14 <18), including parsing, validation and execution. Versions
 * before 17 require the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const graphqlIntegration: (options?: GraphQLOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Graphql";
};
//# sourceMappingURL=index.d.ts.map