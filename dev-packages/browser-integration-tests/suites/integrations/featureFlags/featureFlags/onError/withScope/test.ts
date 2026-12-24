import { expect } from '@playwright/test';
import type { Scope } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../../../utils/fixtures';
import {
  envelopeRequestParser,
  shouldSkipFeatureFlagsTest,
  waitForErrorRequest,
} from '../../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipFeatureFlagsTest());

bugtrackTest('Flag evaluations in forked scopes are stored separately.', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const forkedReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === true);
  const mainReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === false);

  await page.evaluate(() => {
    const BugTrack = (window as any).BugTrack;
    const errorButton = document.querySelector('#error') as HTMLButtonElement;
    const flagsIntegration = (window as any).BugTrack.getClient().getIntegrationByName('FeatureFlags');

    flagsIntegration.addFeatureFlag('shared', true);

    BugTrack.withScope((scope: Scope) => {
      flagsIntegration.addFeatureFlag('forked', true);
      flagsIntegration.addFeatureFlag('shared', false);
      scope.setTag('isForked', true);
      if (errorButton) {
        errorButton.click();
      }
    });

    flagsIntegration.addFeatureFlag('main', true);
    BugTrack.getCurrentScope().setTag('isForked', false);
    errorButton.click();
    return true;
  });

  const forkedReq = await forkedReqPromise;
  const forkedEvent = envelopeRequestParser(forkedReq);

  const mainReq = await mainReqPromise;
  const mainEvent = envelopeRequestParser(mainReq);

  expect(forkedEvent.contexts?.flags?.values).toEqual([
    { flag: 'forked', result: true },
    { flag: 'shared', result: false },
  ]);

  expect(mainEvent.contexts?.flags?.values).toEqual([
    { flag: 'shared', result: true },
    { flag: 'main', result: true },
  ]);
});
