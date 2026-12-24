import { GLOBAL_OBJ } from '@bugtrack/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBugTrackRelease } from '../src/sdk';

const globalWithRelease = GLOBAL_OBJ as { BUGTRACK_RELEASE?: { id?: string } };

afterEach(() => {
  vi.unstubAllEnvs();
  delete globalWithRelease.BUGTRACK_RELEASE;
});

describe('getBugTrackRelease', () => {
  it('prefers BUGTRACK_RELEASE over the injected release and commit env vars', () => {
    vi.stubEnv('BUGTRACK_RELEASE', 'env-release');
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'vercel-commit-sha');
    globalWithRelease.BUGTRACK_RELEASE = { id: 'injected-release' };

    expect(getBugTrackRelease('fallback')).toBe('env-release');
  });

  it('prefers the release injected by the bundler plugin over commit env vars', () => {
    vi.stubEnv('BUGTRACK_RELEASE', '');
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'vercel-commit-sha');
    globalWithRelease.BUGTRACK_RELEASE = { id: 'injected-release' };

    expect(getBugTrackRelease('fallback')).toBe('injected-release');
  });
});
