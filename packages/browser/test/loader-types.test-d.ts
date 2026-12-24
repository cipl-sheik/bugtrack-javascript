import { expectTypeOf, it, describe } from 'vitest';
import type { Scope } from '@bugtrack/core';
import type { LoaderBugTrack } from '../src/loader-types';

describe('LoaderBugTrack', () => {
  it('exposes the APIs supported by the loader', () => {
    expectTypeOf<LoaderBugTrack>().toHaveProperty('init');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('addBreadcrumb');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('captureMessage');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('captureException');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('captureEvent');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('withScope');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('showReportDialog');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('onLoad');
    expectTypeOf<LoaderBugTrack>().toHaveProperty('forceLoad');
  });

  it('does not expose unsupported APIs', () => {
    expectTypeOf<LoaderBugTrack>().not.toHaveProperty('addIntegration');
    expectTypeOf<LoaderBugTrack>().not.toHaveProperty('captureFeedback');
    expectTypeOf<LoaderBugTrack>().not.toHaveProperty('flush');
    expectTypeOf<LoaderBugTrack>().not.toHaveProperty('close');
  });

  it('uses void return types for queued methods', () => {
    expectTypeOf<LoaderBugTrack['init']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['addBreadcrumb']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['captureMessage']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['captureException']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['captureEvent']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['withScope']>().returns.toBeVoid();
    expectTypeOf<LoaderBugTrack['showReportDialog']>().returns.toBeVoid();
  });

  it('keeps the parameters of the SDK methods', () => {
    expectTypeOf<LoaderBugTrack['init']>().toBeCallableWith({ dsn: 'https://public@dsn.ingest.bugtrack.io/1337' });
    expectTypeOf<LoaderBugTrack['captureException']>().toBeCallableWith(new Error('test'), { tags: { foo: 'bar' } });
    expectTypeOf<LoaderBugTrack['captureMessage']>().toBeCallableWith('test', 'warning');
    expectTypeOf<LoaderBugTrack['onLoad']>().toBeCallableWith(() => {});
  });

  it('only exposes the callback overload of withScope', () => {
    expectTypeOf<LoaderBugTrack['withScope']>().toBeCallableWith(scope => {
      scope.setTag('foo', 'bar');
    });
    expectTypeOf<LoaderBugTrack['withScope']>().parameters.toEqualTypeOf<[callback: (scope: Scope) => void]>();
  });
});
