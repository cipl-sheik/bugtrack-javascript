import { expect, test } from '@playwright/test';
import { waitForError } from '@bugtrack-internal/test-utils';

test('Sends a client-side exception to BugTrack', async ({ page }) => {
  const errorPromise = waitForError('create-remix-app-v2-non-vite', errorEvent => {
    return errorEvent.exception?.values?.[0].value === 'I am an error!';
  });

  await page.goto('/');

  const exceptionButton = page.locator('id=exception-button');
  await exceptionButton.click();

  const errorEvent = await errorPromise;

  expect(errorEvent).toBeDefined();
});

test('Sends a client-side ErrorBoundary exception to BugTrack', async ({ page }) => {
  const errorPromise = waitForError('create-remix-app-v2-non-vite', errorEvent => {
    return errorEvent.exception?.values?.[0].value === 'BugTrack React Component Error';
  });

  await page.goto('/client-error');

  const errorEvent = await errorPromise;

  expect(errorEvent).toBeDefined();
});
