import { expect, test } from '@playwright/test';
import { collectStreamedSpans } from '@bugtrack-internal/test-utils';

test('sends a server action span on pageload', async ({ page }) => {
  const spansPromise = collectStreamedSpans(
    'solidstart-spa',
    spans =>
      spans.some(span => span.is_segment && span.name === 'POST getPrefecture') &&
      spans.some(span => span.name === 'getPrefecture' && !span.is_segment),
  );

  await page.goto('/users/6');

  const spans = await spansPromise;
  const functionSpan = spans.find(span => span.name === 'getPrefecture' && !span.is_segment);

  expect(functionSpan).toBeDefined();
  expect(functionSpan?.attributes).toMatchObject({
    'bugtrack.op': { value: 'function', type: 'string' },
    'bugtrack.origin': { value: 'auto.function.solidstart', type: 'string' },
    'code.function.name': { value: 'getPrefecture', type: 'string' },
  });
});

test('sends a server action span on client navigation', async ({ page }) => {
  const spansPromise = collectStreamedSpans(
    'solidstart-spa',
    spans =>
      spans.some(span => span.is_segment && span.name === 'POST getPrefecture') &&
      spans.some(span => span.name === 'getPrefecture' && !span.is_segment),
  );

  await page.goto('/');
  await page.locator('#navLink').click();
  await page.waitForURL('/users/5');

  const spans = await spansPromise;
  const functionSpan = spans.find(span => span.name === 'getPrefecture' && !span.is_segment);

  expect(functionSpan).toBeDefined();
  expect(functionSpan?.attributes).toMatchObject({
    'bugtrack.op': { value: 'function', type: 'string' },
    'bugtrack.origin': { value: 'auto.function.solidstart', type: 'string' },
    'code.function.name': { value: 'getPrefecture', type: 'string' },
  });
});
