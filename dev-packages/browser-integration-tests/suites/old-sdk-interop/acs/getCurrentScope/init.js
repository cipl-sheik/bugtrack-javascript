import * as BugTrack from '@bugtrack/browser';

/**
 * This simulates an relatively new v7 SDK setting acs on the __BUGTRACK__ carrier.
 * see: https://github.com/bugtrack/bugtrack-javascript/issues/12054
 */
window.__BUGTRACK__ = {
  acs: {
    getCurrentScope: () => {
      return 'scope';
    },
  },
};

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
