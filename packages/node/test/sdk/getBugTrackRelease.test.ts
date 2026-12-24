import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBugTrackRelease } from '../../src/sdk/api';

// Higher-priority env vars that may be set on CI (e.g. GITHUB_SHA on GitHub Actions)
// and would take precedence over the Heroku vars we're testing.
const HIGHER_PRIORITY_ENV_VARS = [
  'BUGTRACK_RELEASE',
  'GITHUB_SHA',
  'CI_MERGE_REQUEST_SOURCE_BRANCH_SHA',
  'CI_BUILD_REF',
  'CI_COMMIT_SHA',
  'BITBUCKET_COMMIT',
];

beforeEach(() => {
  for (const key of HIGHER_PRIORITY_ENV_VARS) {
    vi.stubEnv(key, '');
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('getBugTrackRelease', () => {
  it('falls back to HEROKU_SLUG_COMMIT if HEROKU_BUILD_COMMIT is not set', () => {
    vi.stubEnv('HEROKU_SLUG_COMMIT', 'heroku-slug-commit-sha');

    expect(getBugTrackRelease()).toBe('heroku-slug-commit-sha');
  });

  it('falls back when the only commit env var is its own name', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'VERCEL_GIT_COMMIT_SHA');

    expect(getBugTrackRelease('fallback')).toBe('fallback');
  });
});
