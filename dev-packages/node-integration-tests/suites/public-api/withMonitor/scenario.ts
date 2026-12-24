import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.withMonitor(
  'cron-job-1',
  async () => {
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  },
  {
    schedule: { type: 'crontab', value: '* * * * *' },
  },
);

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.withMonitor(
  'cron-job-2',
  async () => {
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  },
  {
    schedule: { type: 'crontab', value: '* * * * *' },
    isolateTrace: true,
  },
);

setTimeout(() => {
  process.exit();
}, 500);
