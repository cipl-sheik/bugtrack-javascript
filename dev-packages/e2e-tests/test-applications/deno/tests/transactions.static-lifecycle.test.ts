import { expect, test } from '@playwright/test';
import { waitForTransaction } from '@bugtrack-internal/test-utils';

test('Sends transaction with BugTrack.startSpan', async ({ baseURL }) => {
  const transactionPromise = waitForTransaction('deno', event => {
    return event?.spans?.some(span => span.description === 'test-bugtrack-span') ?? false;
  });

  await fetch(`${baseURL}/test-bugtrack-span`);

  const transaction = await transactionPromise;

  expect(transaction.spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        description: 'test-bugtrack-span',
        origin: 'manual',
      }),
    ]),
  );
});

test('Sends transaction with OTel tracer.startSpan despite pre-existing provider', async ({ baseURL }) => {
  const transactionPromise = waitForTransaction('deno', event => {
    return event?.spans?.some(span => span.description === 'test-otel-span') ?? false;
  });

  await fetch(`${baseURL}/test-otel-span`);

  const transaction = await transactionPromise;

  expect(transaction.spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        description: 'test-otel-span',
        origin: 'manual',
      }),
    ]),
  );

  const otelSpan = transaction.spans!.find((s: any) => s.description === 'test-otel-span');
  expect(otelSpan).toBeDefined();
  // INTERNAL (and other unmapped) kinds must not get a synthetic `otel.span` op
  expect(otelSpan!.op).toBeUndefined();
});

test('Sends transaction with OTel tracer.startActiveSpan', async ({ baseURL }) => {
  const transactionPromise = waitForTransaction('deno', event => {
    return event?.spans?.some(span => span.description === 'test-otel-active-span') ?? false;
  });

  await fetch(`${baseURL}/test-otel-active-span`);

  const transaction = await transactionPromise;

  expect(transaction.spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        description: 'test-otel-active-span',
        origin: 'manual',
      }),
    ]),
  );

  const otelSpan = transaction.spans!.find((s: any) => s.description === 'test-otel-active-span');
  expect(otelSpan).toBeDefined();
  expect(otelSpan!.op).toBeUndefined();
});

test('OTel span appears as child of BugTrack span (interop)', async ({ baseURL }) => {
  const transactionPromise = waitForTransaction('deno', event => {
    return event?.spans?.some(span => span.description === 'bugtrack-parent') ?? false;
  });

  await fetch(`${baseURL}/test-interop`);

  const transaction = await transactionPromise;

  expect(transaction.spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        description: 'bugtrack-parent',
        origin: 'manual',
      }),
      expect.objectContaining({
        description: 'otel-child',
        origin: 'manual',
      }),
    ]),
  );

  // Verify the OTel span is a child of the BugTrack span
  const bugtrackSpan = transaction.spans!.find((s: any) => s.description === 'bugtrack-parent');
  const otelSpan = transaction.spans!.find((s: any) => s.description === 'otel-child');
  expect(otelSpan!.parent_span_id).toBe(bugtrackSpan!.span_id);
  expect(otelSpan!.op).toBeUndefined();
});
