import * as BugTrack from '@bugtrack/node';
fetch('http://localhost:9999/external').catch(async () => {
  await BugTrack.flush();
});
