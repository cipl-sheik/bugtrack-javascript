import * as BugTrack from '@bugtrack/aws-serverless';

export const handler = awslambda.streamifyResponse(async (event, responseStream, context) => {
  BugTrack.startSpan({ name: 'manual-span', op: 'test' }, async () => {
    responseStream.write('Hello, world!');
    responseStream.end();
  });
});
