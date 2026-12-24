const x = 'first';
const y = 'second';

BugTrack.captureMessage(BugTrack.parameterize`This is a log statement with ${x} and ${y} params`);
