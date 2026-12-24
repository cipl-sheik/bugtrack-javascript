import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

const client = BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  defaultIntegrations: false,
});

const customScope = new BugTrack.Scope();
customScope.setClient(client);
customScope.update({ user: { username: 'h4cktor' } });

async function run(): Promise<void> {
  BugTrack.logger.info('test info', { foo: 'bar1' }, { scope: customScope });
  BugTrack.logger.info('test info with %d', [1], { foo: 'bar2' }, { scope: customScope });
  BugTrack.logger.info(BugTrack.logger.fmt`test info with fmt ${1}`, { foo: 'bar3' }, { scope: customScope });
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
