import * as BugTrack from '@bugtrack/node';

// Another SDK in this process (e.g. the Next.js Edge Runtime SDK) sends to BugTrack without suppressing our tracing
const bugtrackUrl = `${process.env.SERVER_URL}/api/1337/envelope/?bugtrack_version=7&bugtrack_key=public&bugtrack_client=other`;

BugTrack.startSpan({ name: 'test_span' }, async () => {
  await fetch(bugtrackUrl).then(res => res.text());
  const response = await fetch(`${process.env.SERVER_URL}/api/v0`);

  await response.text();
});
