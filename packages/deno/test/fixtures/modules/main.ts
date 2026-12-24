import * as BugTrack from '../../../build/esm/index.js';

BugTrack.init({
  dsn: 'https://username@domain/123',
  defaultIntegrations: false,
  integrations: [BugTrack.modulesIntegration()],
  beforeSend(event) {
    // oxlint-disable-next-line no-console
    console.log(JSON.stringify(event.modules));
    return null;
  },
});

BugTrack.captureException(new Error('test'));
await BugTrack.flush();
