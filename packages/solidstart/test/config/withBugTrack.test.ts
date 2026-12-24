import type { Nitro } from 'nitropack';
import type { Plugin } from 'vite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { withBugTrack } from '../../src/config';

const userDefinedNitroRollupBeforeHookMock = vi.fn();
const userDefinedNitroCloseHookMock = vi.fn();
const addInstrumentationFileToBuildMock = vi.fn();
const addBugTrackTopImportMock = vi.fn();

vi.mock('../../src/config/addInstrumentation', () => ({
  addInstrumentationFileToBuild: (...args: unknown[]) => addInstrumentationFileToBuildMock(...args),
  addBugTrackTopImport: (...args: unknown[]) => addBugTrackTopImportMock(...args),
}));

// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionRollupMock = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'bugtrack-orchestrion-disabled' : 'bugtrack-orchestrion-plugin',
}));
const commonJSInteropOptionsMock = {
  requireReturnsDefault: vi.fn(),
  ignoreTryCatch: vi.fn(),
};
vi.mock('@bugtrack/server-utils/orchestrion/rollup', () => ({
  bugtrackOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionRollupMock(options),
  bugtrackCommonJSInteropPlugin: () => ({ name: 'bugtrack-commonjs-interop' }),
  commonJSInteropOptions: () => commonJSInteropOptionsMock,
}));
// Without a configured name, the real function falls back to the git SHA of this repository.
vi.mock('@bugtrack/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  resolveReleaseName: (name?: string) => name,
}));

vi.mock('@bugtrack/server-utils/orchestrion/config', () => ({
  INSTRUMENTED_MODULE_NAMES: ['mysql', 'ioredis'],
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('withBugTrack()', () => {
  const solidStartConfig = {
    middleware: './src/middleware.ts',
    server: {
      hooks: {
        close: userDefinedNitroCloseHookMock,
        'rollup:before': userDefinedNitroRollupBeforeHookMock,
      },
    },
  };
  const nitroOptions: Nitro = {
    options: {
      buildDir: '/path/to/buildDir',
      output: {
        serverDir: '/path/to/serverDir',
      },
      preset: 'vercel',
    },
  };
  const rollupConfig = { plugins: [] };

  function callBugTrackNitroModule(config: ReturnType<typeof withBugTrack>): { hookFn: (...args: unknown[]) => unknown } {
    const modules = (config?.server as { modules?: unknown[] })?.modules || [];
    const bugtrackModule = modules[modules.length - 1] as (nitro: Nitro) => void;
    let hookFn: (...args: unknown[]) => unknown = () => {};
    const fakeNitro = {
      ...nitroOptions,
      hooks: {
        hook: (_name: string, fn: (...args: unknown[]) => unknown) => {
          hookFn = fn;
        },
      },
    } as unknown as Nitro;
    bugtrackModule(fakeNitro);
    return { hookFn };
  }

  it('registers a nitro module that hooks into rollup:before to add the instrumentation file', async () => {
    const config = withBugTrack(solidStartConfig, {});
    const { hookFn } = callBugTrackNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addInstrumentationFileToBuildMock).toHaveBeenCalledWith(nitroOptions);
  });

  it('registers the managed tunnel plugin through server.plugins and keeps user plugins', () => {
    const config = withBugTrack({ server: { plugins: ['./user-plugin.ts'] } }, {});

    expect((config?.server as { plugins?: string[] }).plugins).toEqual([
      './user-plugin.ts',
      // Vitest serves the source file, the built package the transpiled one.
      expect.stringMatching(/\/nitro\/tunnelPlugin\.[jt]s$/),
    ]);
  });

  it('adds the release to the pages through a Nitro plugin that reads it from the server bundle', async () => {
    const config = withBugTrack({}, { release: { name: 'my-release' } });
    const { hookFn } = callBugTrackNitroModule(config);
    const plugins: Array<{ name: string; banner?: string }> = [];
    await hookFn(nitroOptions, { plugins });

    expect((config?.server as { plugins?: string[] }).plugins).toContainEqual(
      expect.stringMatching(/\/nitro\/releasePlugin\.[jt]s$/),
    );
    expect(plugins).toContainEqual({
      name: 'bugtrack-solidstart-release',
      banner: 'globalThis.__bugtrack_solidstart_release = "my-release";',
    });
  });

  it('does not add the release to the pages when `release.inject` is false', async () => {
    const config = withBugTrack({}, { release: { name: 'my-release', inject: false } });
    const { hookFn } = callBugTrackNitroModule(config);
    const plugins: Array<{ name: string }> = [];
    await hookFn(nitroOptions, { plugins });

    expect((config?.server as { plugins?: string[] }).plugins).not.toContainEqual(
      expect.stringMatching(/releasePlugin/),
    );
    expect(plugins.map(plugin => plugin.name)).not.toContain('bugtrack-solidstart-release');
  });

  it('does not override user-defined hooks in server.hooks', () => {
    const config = withBugTrack(solidStartConfig, {});
    expect(config?.server.hooks?.['rollup:before']).toBe(userDefinedNitroRollupBeforeHookMock);
    expect(config?.server.hooks?.close).toBe(userDefinedNitroCloseHookMock);
  });

  it('adds the instrumentation file as top level import when configured as top-level-import', async () => {
    const config = withBugTrack(solidStartConfig, { autoInjectServerBugTrack: 'top-level-import' });
    const { hookFn } = callBugTrackNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addBugTrackTopImportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          buildDir: '/path/to/buildDir',
          output: {
            serverDir: '/path/to/serverDir',
          },
          preset: 'vercel',
        },
      }),
    );
  });

  it('does not add the instrumentation file as top level import if autoInjectServerBugTrack is undefined', async () => {
    const config = withBugTrack(solidStartConfig, { autoInjectServerBugTrack: undefined });
    const { hookFn } = callBugTrackNitroModule(config);
    await hookFn(nitroOptions, rollupConfig);
    expect(addBugTrackTopImportMock).not.toHaveBeenCalled();
  });

  it('adds the bugtrack solidstart vite plugin', () => {
    const config = withBugTrack(solidStartConfig, {
      project: 'project',
      org: 'org',
      authToken: 'token',
    });
    const names = config?.vite.plugins.flat().map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'bugtrack-solidstart-tunnel-base-path',
      'bugtrack-solidstart-build-instrumentation-file',
      'bugtrack-solidstart-update-source-map-setting',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
    ]);
  });

  it('extends the passed in vite config object', () => {
    const config = withBugTrack(
      {
        ...solidStartConfig,
        vite: {
          plugins: [{ name: 'my-test-plugin' }],
        },
      },
      {
        project: 'project',
        org: 'org',
        authToken: 'token',
      },
    );

    const names = config?.vite.plugins.flat().map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'bugtrack-solidstart-tunnel-base-path',
      'bugtrack-solidstart-build-instrumentation-file',
      'bugtrack-solidstart-update-source-map-setting',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
      'my-test-plugin',
    ]);
  });

  it('extends the passed in vite function config', () => {
    const config = withBugTrack(
      {
        ...solidStartConfig,
        vite() {
          return { plugins: [{ name: 'my-test-plugin' }] };
        },
      },
      {
        project: 'project',
        org: 'org',
        authToken: 'token',
      },
    );

    const names = config
      ?.vite()
      .plugins.flat()
      .map((plugin: Plugin) => plugin.name);
    expect(names).toEqual([
      'bugtrack-solidstart-tunnel-base-path',
      'bugtrack-solidstart-build-instrumentation-file',
      'bugtrack-solidstart-update-source-map-setting',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
      'my-test-plugin',
    ]);
  });

  it('preserves existing server modules', () => {
    const existingModule = vi.fn();
    const config = withBugTrack(
      {
        ...solidStartConfig,
        server: {
          ...solidStartConfig.server,
          modules: [existingModule],
        },
      },
      {},
    );
    const modules = (config?.server as { modules?: unknown[] })?.modules || [];
    expect(modules).toHaveLength(2);
    expect(modules[0]).toBe(existingModule);
    expect(typeof modules[1]).toBe('function');
  });

  describe('orchestrion build-time instrumentation', () => {
    it('pushes the orchestrion plugin into the rollup config by default', async () => {
      const config = withBugTrack(solidStartConfig, {});
      const { hookFn } = callBugTrackNitroModule(config);
      const plugins: Array<{ name: string }> = [];
      await hookFn(nitroOptions, { plugins });
      expect(orchestrionRollupMock).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
      expect(plugins.map(plugin => plugin.name)).toEqual(['bugtrack-orchestrion-plugin', 'bugtrack-commonjs-interop']);
    });

    it('force-inlines the instrumented modules into server.externals by default', () => {
      const config = withBugTrack(solidStartConfig, {});
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals?.inline).toEqual(['mysql', 'ioredis', 'standard-as-callback']);
    });

    it('preserves and dedupes existing inline externals', () => {
      const config = withBugTrack(
        {
          ...solidStartConfig,
          server: {
            ...solidStartConfig.server,
            externals: { inline: ['ioredis', 'custom-dependency'] },
          },
        } as Parameters<typeof withBugTrack>[0],
        {},
      );
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals?.inline).toEqual(['ioredis', 'custom-dependency', 'mysql', 'standard-as-callback']);
    });

    it('sets the CommonJS interop options for the inlined drivers by default', () => {
      const config = withBugTrack(solidStartConfig, {});
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toEqual(commonJSInteropOptionsMock);
    });

    it('preserves user-provided CommonJS options', () => {
      const userRequireReturnsDefault = vi.fn();
      const config = withBugTrack(
        {
          ...solidStartConfig,
          server: {
            ...solidStartConfig.server,
            commonJS: { requireReturnsDefault: userRequireReturnsDefault },
          },
        } as Parameters<typeof withBugTrack>[0],
        {},
      );
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toEqual({
        requireReturnsDefault: userRequireReturnsDefault,
        ignoreTryCatch: commonJSInteropOptionsMock.ignoreTryCatch,
      });
    });

    it('adds an inert orchestrion plugin and skips externals when buildTimeInstrumentation is false', async () => {
      const config = withBugTrack(solidStartConfig, { buildTimeInstrumentation: false });
      const { hookFn } = callBugTrackNitroModule(config);
      const plugins: Array<{ name: string }> = [];
      await hookFn(nitroOptions, { plugins });
      expect(orchestrionRollupMock).not.toHaveBeenCalled();
      expect(plugins).toHaveLength(0);
      const externals = (config?.server as { externals?: { inline?: string[] } })?.externals;
      expect(externals).toBeUndefined();
      const commonJS = (config?.server as { commonJS?: Record<string, unknown> })?.commonJS;
      expect(commonJS).toBeUndefined();
    });
  });
});
