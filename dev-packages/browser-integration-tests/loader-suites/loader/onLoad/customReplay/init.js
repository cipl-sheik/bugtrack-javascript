BugTrack.onLoad(function () {
  BugTrack.init({
    traceLifecycle: 'static',
    integrations: [
      // Without this syntax, this will be re-written by the test framework
      window['BugTrack'].replayIntegration({
        useCompression: false,
      }),
    ],

    replaysSessionSampleRate: 1,
  });
});
