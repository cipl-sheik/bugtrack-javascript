import { expect } from '@playwright/test';
import type { Scope } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../../../utils/fixtures';
import {
  envelopeRequestParser,
  shouldSkipFeatureFlagsTest,
  waitForErrorRequest,
} from '../../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipFeatureFlagsTest());

bugtrackTest('GrowthBook onError: forked scopes are isolated', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  await page.goto(url);

  const forkedReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === true);
  const mainReqPromise = waitForErrorRequest(page, event => !!event.tags?.isForked === false);

  await page.evaluate(() => {
    const BugTrack = (window as any).BugTrack;
    const errorButton = document.querySelector('#error') as HTMLButtonElement;
    const gb = new (window as any).GrowthBook();

    gb.__setOn('shared', true);
    gb.__setOn('main', true);

    gb.isOn('shared');

    BugTrack.withScope((scope: Scope) => {
      gb.__setOn('forked', true);
      gb.__setOn('shared', false);
      gb.isOn('forked');
      gb.isOn('shared');
      scope.setTag('isForked', true);
      errorButton.click();
    });

    gb.isOn('main');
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
