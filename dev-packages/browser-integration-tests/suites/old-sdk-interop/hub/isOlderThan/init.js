import * as BugTrack from '@bugtrack/browser';

/**
 * This simulates an old, pre-v8 SDK setting itself up on the global __BUGTRACK__ carrier.
 * see: https://github.com/bugtrack/bugtrack-javascript/issues/12155
 */
window.__BUGTRACK__ = {
  hub: {
    isOlderThan: version => {
      return version < 7;
    },
  },
};

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
