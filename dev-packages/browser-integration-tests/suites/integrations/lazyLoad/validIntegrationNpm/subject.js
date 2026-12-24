window._testLazyLoadIntegration = async function run() {
  const integration = await window._testBugTrack.lazyLoadIntegration('httpClientIntegration');

  window._testBugTrack.getClient()?.addIntegration(integration());

  window._integrationLoaded = true;
};
