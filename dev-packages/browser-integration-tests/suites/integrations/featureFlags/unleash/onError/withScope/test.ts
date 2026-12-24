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

  const forkedReqPromise = waitForErrorRequest(page, event => !!event.tags && event.tags.isForked === true);
  const mainReqPromise = waitForErrorRequest(page, event => !!event.tags && event.tags.isForked === false);

  await page.evaluate(() => {
    const BugTrack = (window as any).BugTrack;
    const errorButton = document.querySelector('#error') as HTMLButtonElement;
    const unleash = new (window as any).UnleashClient();

    unleash.isEnabled('strFeat');

    BugTrack.withScope((scope: Scope) => {
      unleash.isEnabled('disabledFeat');
      unleash.isEnabled('strFeat');
      scope.setTag('isForked', true);
      if (errorButton) {
        errorButton.click();
      }
    });

    unleash.isEnabled('noPayloadFeat');
    BugTrack.getCurrentScope().setTag('isForked', false);
    errorButton.click();
    return true;
  });

  const forkedReq = await forkedReqPromise;
  const forkedEvent = envelopeRequestParser(forkedReq);

  const mainReq = await mainReqPromise;
  const mainEvent = envelopeRequestParser(mainReq);

  expect(forkedEvent.contexts?.flags?.values).toEqual([
    { flag: 'disabledFeat', result: false },
    { flag: 'strFeat', result: true },
  ]);

  expect(mainEvent.contexts?.flags?.values).toEqual([
    { flag: 'strFeat', result: true },
    { flag: 'noPayloadFeat', result: true },
  ]);
});
