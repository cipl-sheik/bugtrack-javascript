import { describe, expectTypeOf, it } from 'vitest';
import type { BugTrackNuxtModuleOptions } from '../../src/common/types';

describe('BugTrack Nuxt build-time options type', () => {
  it('includes all options based on type BuildTimeOptionsBase', () => {
    const completeOptions: BugTrackNuxtModuleOptions = {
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
        rewriteSources: (source: string) => source,
        resolveSourceMap: (artifactPath: string) => `${artifactPath}.map`,
      },
      moduleMetadata: { team: 'sdk' },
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
      buildTimeInstrumentation: false,

      // --- BugTrackNuxtModuleOptions specific options ---
      enabled: true,
      autoInjectServerBugTrack: 'experimental_dynamic-import',
      configDir: '~/custom-config',
      experimental_entrypointWrappedFunctions: ['default', 'handler', 'server', 'customExport'],
    };

    expectTypeOf(completeOptions).toEqualTypeOf<BugTrackNuxtModuleOptions>();
  });

  it('rejects the removed `unstable_bugtrackBundlerPluginOptions`', () => {
    const options: BugTrackNuxtModuleOptions = {
      // @ts-expect-error - removed in v11, use the top-level build options instead
      unstable_bugtrackBundlerPluginOptions: {
        sourcemaps: { assets: './dist/**/*' },
      },
    };

    expectTypeOf(options).toEqualTypeOf<BugTrackNuxtModuleOptions>();
  });

  it('allows partial configuration', () => {
    const minimalOptions: BugTrackNuxtModuleOptions = { enabled: true };

    expectTypeOf(minimalOptions).toEqualTypeOf<BugTrackNuxtModuleOptions>();

    const partialOptions: BugTrackNuxtModuleOptions = {
      enabled: true,
      debug: false,
    };

    expectTypeOf(partialOptions).toEqualTypeOf<BugTrackNuxtModuleOptions>();
  });
});
