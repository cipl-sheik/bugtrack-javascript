import * as BugTrack from '@bugtrack/nextjs';

export const dynamic = 'force-dynamic';

export default async function FeatureFlagServerComponent() {
  BugTrack.buildLaunchDarklyFlagUsedHandler();
  BugTrack.launchDarklyIntegration();
  BugTrack.openFeatureIntegration();
  new BugTrack.OpenFeatureIntegrationHook();
  // @ts-ignore - we just want to test that the statsigIntegration is imported
  BugTrack.statsigIntegration();
  // @ts-ignore - we just want to test that the unleashIntegration is imported
  BugTrack.unleashIntegration();

  return <div>FeatureFlagServerComponent</div>;
}
