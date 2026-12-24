import 'reflect-metadata';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { BugTrackModule } from '../src/setup';

describe('BugTrackModule', () => {
  it('registers the tracing interceptor once when imported with forRoot()', () => {
    const staticProviders: unknown[] = Reflect.getMetadata('providers', BugTrackModule) ?? [];
    const dynamicProviders: unknown[] = BugTrackModule.forRoot().providers ?? [];

    const interceptors = [...staticProviders, ...dynamicProviders].filter(
      provider => (provider as { provide?: unknown }).provide === APP_INTERCEPTOR,
    );

    expect(interceptors).toHaveLength(1);
  });
});
