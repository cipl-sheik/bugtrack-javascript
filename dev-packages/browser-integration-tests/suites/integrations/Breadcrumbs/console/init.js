import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  defaultIntegrations: false,
  integrations: [BugTrack.breadcrumbsIntegration(), BugTrack.consoleIntegration()],
});
