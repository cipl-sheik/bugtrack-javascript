const BugTrack = require('@bugtrack/aws-serverless');

exports.handler = async event => {
  if (event.tag) {
    BugTrack.setTag('invocation_tag', event.tag);
  }

  BugTrack.captureException(new Error(event.errorMessage));
};
