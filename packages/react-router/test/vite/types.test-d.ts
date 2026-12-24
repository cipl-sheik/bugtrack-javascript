import { describe, expectTypeOf, it } from 'vitest';
import type { BugTrackReactRouterBuildOptions } from '../../src/vite/types';

describe('BugTrack React-Router build-time options type', () => {
  it('includes all options based on type BuildTimeOptionsBase', () => {
    const completeOptions: BugTrackReactRouterBuildOptions = {
      // --- BuildTimeOptionsBase options ---
      org: 'test-org',
      project: ['test-project', 'other-project'],
      authToken: 'test-auth-token',
      bugtrackUrl: 'https://bugtrack.io',
      headers: { Authorization: ' Bearer test-auth-token' },
      telemetry: true,
      silent: false,
      // eslint-disable-next-line no-console
      errorHandler: (err: Error) => console.warn(err),
      debug: false,
      sourcemaps: {
        disable: false,
        assets: ['./dist/**/*'],
        ignore: ['./dist/*.map'],
        filesToDeleteAfterUpload: ['./dist/*.map'],
      },
      release: {
        name: 'test-release-1.0.0',
        create: true,
        finalize: true,
        dist: 'test-dist',
        vcsRemote: 'origin',
        setCommits: {
          auto: false,
          repo: 'test/repo',
          commit: 'abc123',
          previousCommit: 'def456',
          ignoreMissing: false,
          ignoreEmpty: false,
        },
        deploy: {
          env: 'production',
          started: 1234567890,
          finished: 1234567900,
          time: 10,
          name: 'deployment-name',
          url: 'https://example.com',
        },
      },
      bundleSizeOptimizations: {
        excludeDebugStatements: true,
        excludeTracing: false,
        excludeReplayShadowDom: true,
        excludeReplayIframe: true,
        excludeReplayWorker: true,
      },

      // --- BugTrackReactRouterBuildOptions specific options ---
      reactComponentAnnotation: { enabled: true, ignoredComponents: ['IgnoredComponent1', 'IgnoredComponent2'] },
    };

    expectTypeOf(completeOptions).toEqualTypeOf<BugTrackReactRouterBuildOptions>();
  });

  it('allows partial configuration', () => {
    const minimalOptions: BugTrackReactRouterBuildOptions = { reactComponentAnnotation: { enabled: true } };

    expectTypeOf(minimalOptions).toEqualTypeOf<BugTrackReactRouterBuildOptions>();

    const partialOptions: BugTrackReactRouterBuildOptions = {
      reactComponentAnnotation: { enabled: true },
      debug: false,
    };

    expectTypeOf(partialOptions).toEqualTypeOf<BugTrackReactRouterBuildOptions>();
  });

  it('rejects `sourcemaps.resolveSourceMap`, which React Router cannot honour', () => {
    const options: BugTrackReactRouterBuildOptions = {
      sourcemaps: {
        assets: ['./build/**/*'],
        // @ts-expect-error - omitted: uploads go through `BugTrackCli` in `bugtrackOnBuildEnd`, not the
        // Vite plugin, so there is nowhere to apply this hook
        resolveSourceMap: (artifactPath: string) => `${artifactPath}.map`,
      },
    };

    expectTypeOf(options).toEqualTypeOf<BugTrackReactRouterBuildOptions>();
  });
});
