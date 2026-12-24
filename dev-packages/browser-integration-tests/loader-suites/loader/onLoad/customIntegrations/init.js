class CustomIntegration {
  constructor() {
    this.name = 'CustomIntegration';
  }

  setupOnce() {}
}

BugTrack.onLoad(function () {
  BugTrack.init({
    traceLifecycle: 'static',
    integrations: [new CustomIntegration()],
  });

  window.__bugtrackLoaded = true;
});
