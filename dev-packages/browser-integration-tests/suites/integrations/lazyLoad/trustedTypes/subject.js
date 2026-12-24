window._testLazyLoadIntegration = async function run() {
  const integration = await window.BugTrack.lazyLoadIntegration('httpClientIntegration');

  window.BugTrack.getClient()?.addIntegration(integration());

  window._integrationLoaded = true;
};
