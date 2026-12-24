import type { BedrockRuntimeOptions } from './services/bedrock-runtime';
export type AwsIntegrationOptions = BedrockRuntimeOptions;
/**
 * Adds tracing for AWS SDK v3 calls, with extra detail for services like S3, SQS, SNS, DynamoDB, Lambda, Kinesis,
 * Step Functions and Bedrock. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const awsIntegration: (options?: BedrockRuntimeOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Aws";
};
//# sourceMappingURL=index.d.ts.map