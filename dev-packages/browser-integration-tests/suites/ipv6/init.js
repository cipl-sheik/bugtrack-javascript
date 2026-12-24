import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@[2001:db8::1]/1337',
  sendClientReports: false,
  defaultIntegrations: false,
});
