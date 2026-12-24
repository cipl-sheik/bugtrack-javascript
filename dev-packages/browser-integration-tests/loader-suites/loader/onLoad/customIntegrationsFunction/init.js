class CustomIntegration {
  constructor() {
    this.name = 'CustomIntegration';
  }

  setupOnce() {}
}

BugTrack.onLoad(function () {
  BugTrack.init({
    traceLifecycle: 'static',
    integrations: integrations => [new CustomIntegration()].concat(integrations),
  });

  window.__bugtrackLoaded = true;
});
