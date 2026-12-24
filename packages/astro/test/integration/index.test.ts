import type * as FsModule from 'fs';
import type { AstroConfig, AstroIntegrationLogger } from 'astro';
import { warnOnIgnoredAutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _getUpdatedSourceMapSettings, bugtrackAstro } from '../../src/integration';
import type { BugTrackOptions } from '../../src/integration/types';

type CapturedSourcemapsOptions = {
  deleteSourcemapsAfterUpload?: boolean;
  sdkDeleteSourceMaps?: (environment?: string) => boolean | undefined;
};

let capturedSourcemapsOptions: CapturedSourcemapsOptions | undefined;

const bugtrackVitePluginSpy = vi.fn((options: { sourcemaps?: CapturedSourcemapsOptions }) => {
  capturedSourcemapsOptions = options.sourcemaps;
  return 'bugtrackVitePlugin';
});

vi.mock('@bugtrack/bundler-plugins/vite', () => ({
  bugtrackVitePlugin: vi.fn((args: { sourcemaps?: CapturedSourcemapsOptions }) => bugtrackVitePluginSpy(args)),
}));

// Without a configured name, the real resolver falls back to the git revision of this checkout.
const resolveReleaseName = vi.fn((name?: string) => name);
vi.mock('@bugtrack/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  resolveReleaseName: (name?: string) => resolveReleaseName(name),
  warnOnIgnoredAutoInstrumentOption: vi.fn(),
}));

// Stub the orchestrion plugin so these stay pure wiring tests (no apm code transformer pulled in).
// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionVite = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'bugtrack-orchestrion-disabled' : 'bugtrack-orchestrion-vite',
}));
vi.mock('@bugtrack/server-utils/orchestrion/vite', () => ({
  bugtrackOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionVite(options),
}));

// The cloudflare adapter path resolves `@bugtrack/cloudflare` via `createRequire` and calls
// `process.exit(1)` when it's missing. Stub the resolver so it always "finds" the package,
// keeping these tests hermetic regardless of what's installed in `node_modules`.
vi.mock('module', async requireActual => {
  const actual = await requireActual<any>();
  return {
    ...actual,
    createRequire: () => ({ resolve: () => '@bugtrack/cloudflare' }),
  };
});

// `isCloudflarePages()` probes for a wrangler config with `pages_build_output_dir`. By default no
// such file exists (Workers); the Pages test flips `wranglerPagesConfig` to a Pages config.
let wranglerPagesConfig: string | undefined;
vi.mock('fs', async requireActual => {
  const actual = await requireActual<typeof FsModule>();
  return {
    ...actual,
    existsSync: (p: unknown) =>
      wranglerPagesConfig !== undefined && String(p).endsWith('wrangler.jsonc') ? true : actual.existsSync(p as string),
    readFileSync: (p: unknown, ...rest: unknown[]) =>
      wranglerPagesConfig !== undefined && String(p).endsWith('wrangler.jsonc')
        ? wranglerPagesConfig
        : (actual.readFileSync as (...args: unknown[]) => string)(p, ...rest),
  };
});

process.env = {
  ...process.env,
  BUGTRACK_AUTH_TOKEN: 'my-token',
};

const updateConfig = vi.fn();
const injectScript = vi.fn();
const config = {
  root: new URL('file://path/to/project'),
  outDir: new URL('file://path/to/project/out'),
} as AstroConfig;

// The server init the integration serves to SSR pages and the middleware as one module.
function getServerInit(updateConfigMock: typeof updateConfig): string | undefined {
  const plugin = updateConfigMock.mock.calls
    .flatMap(([viteConfig]) => viteConfig.vite?.plugins ?? [])
    .find(plugin => plugin?.name === 'bugtrack-astro-server-init');

  return plugin?.load(plugin.resolveId('virtual:@bugtrack/astro/server-init'));
}

const baseConfigHookObject = {
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
  addMiddleware: vi.fn(),
};

describe('bugtrackAstro integration', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('has a name', () => {
    const integration = bugtrackAstro({});
    expect(integration.name).toBe('@bugtrack/astro');
  });

  it('enables "hidden" source maps, asks for their deletion and adds the bugtrack vite plugin if an auth token is detected', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      project: 'my-project',
      telemetry: false,
    });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    // one call each for the sourcemaps vite plugin, the orchestrion plugin and the server init
    expect(updateConfig).toHaveBeenCalledTimes(3);
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        build: {
          sourcemap: 'hidden',
        },
        plugins: [expect.objectContaining({ name: 'bugtrack-astro-vite-build-state' }), 'bugtrackVitePlugin'],
      },
    });
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-vite' }],
      },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        authToken: 'my-token',
        org: 'my-org',
        project: 'my-project',
        telemetry: false,
        debug: false,
        bundleSizeOptimizations: {},
        sourcemaps: {
          assets: ['out/**/*', 'out/**/.prerender/**/*'],
          sdkDeleteSourceMaps: expect.any(Function),
        },
        _metaOptions: {
          telemetry: {
            metaFramework: 'astro',
          },
        },
      }),
    );
  });

  it('passes the raw `autoInstrument` option to the BugTrack Vite plugin', async () => {
    const integration = bugtrackAstro({ autoInstrument: false });
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config: {} });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ autoInstrument: false }));
  });

  it('falls back to default output dir, if out and root dir are not available', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      project: 'my-project',
      telemetry: false,
    });
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config: {} });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        authToken: 'my-token',
        org: 'my-org',
        project: 'my-project',
        telemetry: false,
        debug: false,
        bundleSizeOptimizations: {},
        sourcemaps: {
          assets: ['dist/**/*', 'dist/**/.prerender/**/*'],
          sdkDeleteSourceMaps: expect.any(Function),
        },
        _metaOptions: {
          telemetry: {
            metaFramework: 'astro',
          },
        },
      }),
    );
  });

  it('sets the correct assets glob for vercel if the Vercel adapter is used', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      project: 'my-project',
      telemetry: false,
    });
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      config: {
        // @ts-expect-error - we only need to pass what we actually use
        adapter: { name: '@astrojs/vercel/serverless' },
      },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        authToken: 'my-token',
        org: 'my-org',
        project: 'my-project',
        telemetry: false,
        debug: false,
        bundleSizeOptimizations: {},
        sourcemaps: {
          assets: ['{.vercel,dist}/**/*', '{.vercel,dist}/**/.prerender/**/*'],
          sdkDeleteSourceMaps: expect.any(Function),
        },
        _metaOptions: {
          telemetry: {
            metaFramework: 'astro',
          },
        },
      }),
    );
  });

  it('prefers user-specified assets-globs over the default values', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      project: 'my-project',
      sourcemaps: { assets: ['dist/server/**/*, dist/client/**/*'] },
    });
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      // @ts-expect-error - only passing in partial config
      config: {
        outDir: new URL('file://path/to/project/build'),
      },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        authToken: 'my-token',
        org: 'my-org',
        project: 'my-project',
        telemetry: true,
        debug: false,
        bundleSizeOptimizations: {},
        sourcemaps: {
          assets: ['dist/server/**/*, dist/client/**/*'],
          sdkDeleteSourceMaps: expect.any(Function),
        },
        _metaOptions: {
          telemetry: {
            metaFramework: 'astro',
          },
        },
      }),
    );
  });

  it('lets user-specified filesToDeleteAfterUpload replace the SDK deletion', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      project: 'my-project',
      sourcemaps: { filesToDeleteAfterUpload: ['./custom/path/**/*'] },
    });
    // @ts-expect-error - the hook exists, and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      // @ts-expect-error - only passing in partial config
      config: {
        outDir: new URL('file://path/to/project/build'),
      },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({
          filesToDeleteAfterUpload: ['./custom/path/**/*'],
          sdkDeleteSourceMaps: undefined,
        }),
      }),
    );
  });

  describe('deleteSourcemapsAfterUpload', () => {
    async function runSetup(options: BugTrackOptions, astroConfig: Partial<AstroConfig> = {}): Promise<void> {
      const integration = bugtrackAstro({ org: 'my-org', project: 'my-project', ...options });
      // @ts-expect-error - the hook exists, and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config: astroConfig as AstroConfig,
      });
    }

    function expectSourcemapsOptions({ sdkDeleteSourceMaps, ...sourcemaps }: Record<string, unknown>): void {
      expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
      expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
        expect.objectContaining({ sourcemaps: expect.objectContaining(sourcemaps) }),
      );
      expect(capturedSourcemapsOptions?.sdkDeleteSourceMaps?.()).toBe(sdkDeleteSourceMaps);
    }

    // The bundler plugin calls `sdkDeleteSourceMaps` in its `config` hook, after the build state
    // plugin ran.
    function runBuildStatePlugin(viteConfig: { build?: { outDir?: string } }): void {
      const plugin = updateConfig.mock.calls
        .flatMap(([astroConfigUpdate]) => astroConfigUpdate.vite?.plugins ?? [])
        .find(plugin => plugin?.name === 'bugtrack-astro-vite-build-state');
      plugin.config(viteConfig);
    }

    // Like the bundler plugin, the user's `deleteSourcemapsAfterUpload` wins over the SDK's value.
    function expectDeleteOption(value: boolean | undefined): void {
      expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
      const { deleteSourcemapsAfterUpload, sdkDeleteSourceMaps } = capturedSourcemapsOptions ?? {};
      expect(deleteSourcemapsAfterUpload ?? sdkDeleteSourceMaps?.()).toBe(value);
    }

    it('is `true` when the SDK enabled the source maps', async () => {
      await runSetup({});
      runBuildStatePlugin({ build: { outDir: 'dist/' } });
      expectDeleteOption(true);
    });

    // Older Cloudflare adapters write the Worker there, and wrangler reads its maps.
    it.each(['dist/_worker.js/', '/path/to/project/dist/_worker.js', 'C:\\project\\dist\\_worker.js\\'])(
      'is not set for a build into `%s`',
      async outDir => {
        await runSetup({});
        runBuildStatePlugin({ build: { outDir } });
        expectDeleteOption(undefined);

        runBuildStatePlugin({ build: { outDir: 'dist/' } });
        expectDeleteOption(true);
      },
    );

    it('passes a user-set `true` through, but asks for no SDK deletion of a Cloudflare `_worker.js` build', async () => {
      await runSetup({ sourcemaps: { deleteSourcemapsAfterUpload: true } });
      runBuildStatePlugin({ build: { outDir: 'dist/_worker.js/' } });
      expect(capturedSourcemapsOptions?.deleteSourcemapsAfterUpload).toBe(true);
      expect(capturedSourcemapsOptions?.sdkDeleteSourceMaps?.()).toBeUndefined();
    });

    it.each(['hidden', true] as const)('is not set when the user set `vite.build.sourcemap: %s`', async sourcemap => {
      await runSetup({}, { vite: { build: { sourcemap } } });
      expectDeleteOption(undefined);
    });

    it.each([
      [true, undefined],
      [false, undefined],
      [true, 'hidden'],
      [false, 'hidden'],
    ] as const)('passes a user-set `%s` through when `vite.build.sourcemap` is `%s`', async (value, sourcemap) => {
      await runSetup({ sourcemaps: { deleteSourcemapsAfterUpload: value } }, { vite: { build: { sourcemap } } });
      expectDeleteOption(value);
    });

    it('is not set when the user set `filesToDeleteAfterUpload`', async () => {
      await runSetup({ sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] } });
      expectDeleteOption(undefined);
    });

    it('passes a user-set `true` through, but asks for no SDK deletion with a user glob', async () => {
      await runSetup({
        sourcemaps: { deleteSourcemapsAfterUpload: true, filesToDeleteAfterUpload: ['./dist/**/*.map'] },
      });
      expectSourcemapsOptions({ deleteSourcemapsAfterUpload: true, sdkDeleteSourceMaps: undefined });
      expect(capturedSourcemapsOptions?.sdkDeleteSourceMaps).toBeUndefined();
    });

    // Then the plugin removes all of these maps, also those of chunks outside the user's
    // `assets` or `ignore`.
    it('asks for SDK deletion when the user narrowed the upload', async () => {
      await runSetup({ sourcemaps: { assets: ['./dist/client/**/*'], ignore: ['**/vendor/**'] } });
      expectSourcemapsOptions({
        assets: ['./dist/client/**/*'],
        ignore: ['**/vendor/**'],
        sdkDeleteSourceMaps: true,
      });
    });

    // The output setting overrides `vite.build.sourcemap`, so these maps are the user's.
    it.each([
      { rollupOptions: { output: { sourcemap: true } } },
      { rollupOptions: { output: [{}, { sourcemap: 'hidden' }] } },
      { rolldownOptions: { output: { sourcemap: false } } },
    ] as const)('leaves the source maps to the user with the output options %j', async build => {
      await runSetup({}, { vite: { build } } as Partial<AstroConfig>);
      expectViteSourceMapSetting(undefined);
      expectSourcemapsOptions({ sdkDeleteSourceMaps: undefined });
    });

    // Astro copies the top-level setting into the `client` environment.
    it('asks for SDK deletion of the `client` environment', async () => {
      await runSetup({});
      runBuildStatePlugin({ build: { outDir: 'dist/' } });
      expect(capturedSourcemapsOptions?.sdkDeleteSourceMaps?.('client')).toBe(true);
    });

    it('asks for no SDK deletion of an environment the user set', async () => {
      await runSetup({}, {
        vite: { environments: { client: { build: { sourcemap: true } } } },
      } as Partial<AstroConfig>);
      runBuildStatePlugin({ build: { outDir: 'dist/' } });
      expect(capturedSourcemapsOptions?.sdkDeleteSourceMaps?.('client')).toBeUndefined();
      expectSourcemapsOptions({ sdkDeleteSourceMaps: true });
    });

    it.each(['hidden', true, false] as const)(
      'asks for no SDK deletion when the user set `vite.build.sourcemap: %s`',
      async sourcemap => {
        await runSetup({}, { vite: { build: { sourcemap } } });
        expectSourcemapsOptions({ sdkDeleteSourceMaps: undefined });
      },
    );

    // The maps are removed in this mode too, after the plugin stamps the debug IDs.
    it("is `true` with `disable: 'disable-upload'`", async () => {
      await runSetup({ sourcemaps: { disable: 'disable-upload' } });
      expectSourcemapsOptions({ disable: 'disable-upload', sdkDeleteSourceMaps: true });
    });

    function expectViteSourceMapSetting(sourcemap: 'hidden' | undefined): void {
      const viteConfigUpdate = updateConfig.mock.calls
        .map(([astroConfigUpdate]) => astroConfigUpdate.vite)
        .find(vite =>
          vite?.plugins?.some((plugin: { name?: string }) => plugin?.name === 'bugtrack-astro-vite-build-state'),
        );
      expect(viteConfigUpdate?.build?.sourcemap).toBe(sourcemap);
    }

    it.each([{ upload: false }, { injectDebugIds: false }])(
      'adds the plugin, turns no source maps on and asks for no deletion with %j',
      async sourcemaps => {
        await runSetup({ sourcemaps });
        expectSourcemapsOptions({ ...sourcemaps, sdkDeleteSourceMaps: undefined });
        expectViteSourceMapSetting(undefined);
      },
    );

    // The bundler plugin must only see the `deleteSourcemapsAfterUpload` the user set, because it
    // warns when both options are set.
    it.each([
      [{ delete: true }, 'hidden', undefined],
      [{ delete: false }, 'hidden', undefined],
      [{ upload: false, delete: false }, 'hidden', undefined],
      [{ upload: false, delete: true }, undefined, undefined],
      [{ injectDebugIds: false, delete: false }, undefined, undefined],
      [{ delete: false, deleteSourcemapsAfterUpload: true }, 'hidden', true],
    ] as const)('with %j it sets the source map setting to %s', async (sourcemaps, setting, deleteAfterUpload) => {
      await runSetup({ sourcemaps });
      expectSourcemapsOptions({ ...sourcemaps, sdkDeleteSourceMaps: undefined });
      expect(capturedSourcemapsOptions?.deleteSourcemapsAfterUpload).toBe(deleteAfterUpload);
      expectViteSourceMapSetting(setting);
    });

    it('enables hidden source maps when `upload: true` replaces `disable: true`', async () => {
      await runSetup({ sourcemaps: { disable: true, upload: true } });
      expectSourcemapsOptions({ sdkDeleteSourceMaps: true });
      expectViteSourceMapSetting('hidden');
    });
  });

  it('ignores the removed `sourceMapsUploadOptions` when computing the vite plugin options', async () => {
    const integration = bugtrackAstro({
      org: 'my-org',
      // @ts-expect-error - removed in v11
      sourceMapsUploadOptions: { org: 'my-other-org', enabled: false },
    });
    // @ts-expect-error - the hook exists, and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ org: 'my-org' }));
  });

  it('forwards moduleMetadata to the vite plugin', async () => {
    const integration = bugtrackAstro({ moduleMetadata: { team: 'sdk' } });
    // @ts-expect-error - the hook exists, and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ moduleMetadata: { team: 'sdk' } }));
  });

  // TypeScript rejects the key (see `buildOptions.test-d.ts`); this covers JS configs, which get no
  // type checking.
  it.each(['unstable_bugtrackVitePluginOptions', 'sourceMapsUploadOptions'])(
    'warns via the Astro logger when the removed `%s` is still set',
    async removedOption => {
      const integration = bugtrackAstro({ [removedOption]: { org: 'my-other-org' } });
      // @ts-expect-error - the hook exists, and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

      expect(baseConfigHookObject.logger.warn).toHaveBeenCalledWith(expect.stringContaining(removedOption));
    },
  );

  it('passes top-level applicationKey to the vite plugin', async () => {
    const integration = bugtrackAstro({
      applicationKey: 'my-app-key',
      org: 'my-org',
      project: 'my-project',
    });
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationKey: 'my-app-key',
      }),
    );
  });

  it("doesn't enable source maps if `sourcemaps.disable` is `true`", async () => {
    const integration = bugtrackAstro({
      sourcemaps: { disable: true },
      debug: true,
    });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    // one call each for the module versions plugin, the orchestrion plugin and the server init
    expect(updateConfig).toHaveBeenCalledTimes(3);
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-vite' }],
      },
    });
    expect(updateConfig).not.toHaveBeenCalledWith({ vite: expect.objectContaining({ build: expect.anything() }) });
    // the bundler plugin only injects module versions
    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith({
      debug: true,
      telemetry: false,
      sourcemaps: { upload: false, injectDebugIds: false },
      release: { inject: false, create: false, finalize: false, setCommits: false, deploy: false },
    });
  });

  it("doesn't add the module versions plugin if `sourcemaps.disable` is `true` and the server SDK is disabled", async () => {
    const integration = bugtrackAstro({
      sourcemaps: { disable: true },
      enabled: { client: true, server: false },
    });

    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(0);
  });

  it("doesn't add the module versions plugin in dev mode", async () => {
    const integration = bugtrackAstro({ sourcemaps: { disable: true } });

    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      config,
      command: 'dev',
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(0);
  });

  it('enables source maps if `sourcemaps.disable` is not defined', async () => {
    const integration = bugtrackAstro({});

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    // one call each for the sourcemaps vite plugin, the orchestrion plugin and the server init
    expect(updateConfig).toHaveBeenCalledTimes(3);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
  });

  it("doesn't add the sourcemaps Vite plugin in dev mode", async () => {
    const integration = bugtrackAstro({});

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      config,
      command: 'dev',
    });

    // the sourcemaps plugin is skipped in dev, but the orchestrion plugin and the server init are still wired
    expect(updateConfig).toHaveBeenCalledTimes(2);
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-vite' }],
      },
    });
    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(0);
  });

  it("doesn't add the plugin or enable source maps if the SDK is disabled", async () => {
    const integration = bugtrackAstro({
      enabled: false,
    });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    // neither the sourcemaps nor the orchestrion plugin should be wired
    expect(updateConfig).toHaveBeenCalledTimes(0);
    expect(orchestrionVite).not.toHaveBeenCalled();
    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(0);
  });

  it('adds the orchestrion plugin by default', async () => {
    const integration = bugtrackAstro({});

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-vite' }],
      },
    });
  });

  it('adds an inert orchestrion plugin when `buildTimeInstrumentation` is `false`', async () => {
    const integration = bugtrackAstro({ buildTimeInstrumentation: false });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: false });
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-disabled' }],
      },
    });
  });

  it('adds the orchestrion plugin for the cloudflare workers adapter', async () => {
    const integration = bugtrackAstro({});

    const cloudflareConfig = { ...config, adapter: { name: '@astrojs/cloudflare' } } as AstroConfig;

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      ...baseConfigHookObject,
      updateConfig,
      injectScript,
      config: cloudflareConfig,
    });

    // No wrangler config with `pages_build_output_dir` is present, so this resolves as Workers.
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
    expect(updateConfig).toHaveBeenCalledWith({
      vite: {
        plugins: [{ name: 'bugtrack-orchestrion-vite' }],
      },
    });
  });

  // The plugin returns an array, so it arrives nested.
  describe.each([
    {
      setup: 'bugtrackCloudflareVitePlugin()',
      plugins: [
        { name: 'code-transformer' },
        { name: 'bugtrack-cloudflare-mastra-observability-provider' },
        { name: 'bugtrack-cloudflare-flue-runtime-provider' },
        { name: 'bugtrack-cloudflare-auto-instrument' },
      ],
    },
    {
      setup: 'bugtrackCloudflareVitePlugin({ autoInstrument: false })',
      plugins: [
        { name: 'code-transformer' },
        { name: 'bugtrack-cloudflare-mastra-observability-provider' },
        { name: 'bugtrack-cloudflare-flue-runtime-provider' },
      ],
    },
  ])('with `$setup` from `@bugtrack/cloudflare/vite` in the vite config', ({ plugins }) => {
    const cloudflareConfig = {
      ...config,
      adapter: { name: '@astrojs/cloudflare' },
      vite: { plugins: [plugins] },
    } as AstroConfig;

    it('leaves the orchestrion transform and the Worker wrap to that plugin', async () => {
      const integration = bugtrackAstro({});

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config: cloudflareConfig,
      });

      expect(orchestrionVite).not.toHaveBeenCalled();
      expect(updateConfig).toHaveBeenCalledWith({
        vite: { plugins: [expect.objectContaining({ name: 'bugtrack-astro-cloudflare-suppress-node-warnings' })] },
      });
      expect(updateConfig).not.toHaveBeenCalledWith({
        vite: { plugins: expect.arrayContaining([expect.objectContaining({ name: 'bugtrack-astro-cloudflare' })]) },
      });
    });

    it('does not inject the default server init', async () => {
      const integration = bugtrackAstro({});

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config: cloudflareConfig,
      });

      expect(injectScript).not.toHaveBeenCalledWith('page-ssr', expect.anything());
    });

    it('still injects a server init file', async () => {
      const integration = bugtrackAstro({ serverInitPath: 'my-server-init-path.js' });

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config: cloudflareConfig,
      });

      expect(getServerInit(updateConfig)).toContain('my-server-init-path.js');
    });
  });

  it("doesn't add the orchestrion plugin for the cloudflare pages adapter", async () => {
    // Simulate a Pages project: a wrangler config containing `pages_build_output_dir`.
    wranglerPagesConfig = '{ "pages_build_output_dir": "./dist" }';

    try {
      const integration = bugtrackAstro({});
      const cloudflareConfig = { ...config, adapter: { name: '@astrojs/cloudflare' } } as AstroConfig;

      expect(integration.hooks['astro:config:setup']).toBeDefined();
      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config: cloudflareConfig,
      });

      // Pages has no `withBugTrack` wrap to read the marker, so orchestrion stays off there.
      expect(orchestrionVite).not.toHaveBeenCalled();
      expect(updateConfig).not.toHaveBeenCalledWith({
        vite: {
          plugins: [{ name: 'bugtrack-orchestrion-vite' }],
        },
      });
    } finally {
      wranglerPagesConfig = undefined;
    }
  });

  it("doesn't warn about deprecated options when `buildTimeInstrumentation` is set", async () => {
    const integration = bugtrackAstro({ buildTimeInstrumentation: false });

    const logger = { warn: vi.fn(), info: vi.fn() };

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config, logger });

    expect(logger.warn).not.toHaveBeenCalledWith(expect.stringContaining('buildTimeInstrumentation'));
  });

  it.each([{}, { enabled: true }])('injects client and server init scripts', async options => {
    const integration = bugtrackAstro(options);

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

    expect(injectScript).toHaveBeenCalledTimes(2);
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringContaining('BugTrack.init'));
    expect(getServerInit(updateConfig)).toContain('BugTrack.init');
  });

  it('passes build-time release options to the BugTrack vite plugin and init snippets', async () => {
    const integration = bugtrackAstro({
      project: 'my-project',
      release: { name: '1.0.0', inject: false },
      debug: true,
    });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        release: { name: '1.0.0', inject: false },
        debug: true,
      }),
    );

    expect(injectScript).toHaveBeenCalledTimes(2);
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringContaining('BugTrack.init'));
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringContaining('release: "1.0.0"'));
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringContaining('debug: true'));
    expect(injectScript).toHaveBeenCalledWith(
      'page',
      expect.stringContaining('dsn: import.meta.env.PUBLIC_BUGTRACK_DSN'),
    );
    expect(getServerInit(updateConfig)).toContain('release: "1.0.0"');
  });

  describe('release delivery', () => {
    const getVitePluginNames = (): string[] =>
      updateConfig.mock.calls.flatMap(([viteConfig]) => viteConfig.vite?.plugins ?? []).map(plugin => plugin?.name);

    it('sets the release in the page HTML and turns off the plugin release injection', async () => {
      resolveReleaseName.mockReturnValueOnce('abc123');
      const integration = bugtrackAstro({ release: { setCommits: { auto: true } } });

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

      expect(resolveReleaseName).toHaveBeenCalledWith(undefined);
      expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
        expect.objectContaining({ release: { setCommits: { auto: true }, name: 'abc123', inject: false } }),
      );
      expect(injectScript).toHaveBeenCalledWith('head-inline', 'globalThis.BUGTRACK_RELEASE={id:"abc123"};');
      expect(getVitePluginNames()).toContain('bugtrack-astro-server-release');
    });

    it('keeps the release out of the default client init', async () => {
      const integration = bugtrackAstro({ release: { name: '1.0.0' } });

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

      expect(injectScript).toHaveBeenCalledWith('head-inline', 'globalThis.BUGTRACK_RELEASE={id:"1.0.0"};');
      expect(injectScript).toHaveBeenCalledWith('page', expect.not.stringContaining('release:'));
      expect(getServerInit(updateConfig)).toContain('release: "1.0.0"');
    });

    it.each([
      ['`release.inject` is `false`', { release: { name: '1.0.0', inject: false } }, 'build'],
      ['source maps are disabled', { release: { name: '1.0.0' }, sourcemaps: { disable: true } }, 'build'],
      ['running the dev server', { release: { name: '1.0.0' } }, 'dev'],
    ] as const)("doesn't deliver the release when %s", async (_, options, command) => {
      const integration = bugtrackAstro(options);

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        ...baseConfigHookObject,
        updateConfig,
        injectScript,
        config,
        command,
      });

      expect(injectScript).not.toHaveBeenCalledWith('head-inline', expect.anything());
      expect(getVitePluginNames()).not.toContain('bugtrack-astro-server-release');
    });

    it("doesn't deliver a release when none can be resolved", async () => {
      const integration = bugtrackAstro({});

      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({ ...baseConfigHookObject, updateConfig, injectScript, config });

      expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ release: undefined }));
      expect(injectScript).not.toHaveBeenCalledWith('head-inline', expect.anything());
      expect(injectScript).toHaveBeenCalledWith(
        'page',
        expect.stringContaining('release: import.meta.env.PUBLIC_VERCEL_GIT_COMMIT_SHA'),
      );
    });
  });

  it("doesn't inject client init script if `enabled.client` is `false`", async () => {
    const integration = bugtrackAstro({ enabled: { client: false } });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

    expect(injectScript).toHaveBeenCalledTimes(1);
    expect(getServerInit(updateConfig)).toContain('BugTrack.init');
  });

  it("doesn't inject server init script if `enabled.server` is `false`", async () => {
    const integration = bugtrackAstro({ enabled: { server: false } });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

    expect(injectScript).toHaveBeenCalledTimes(1);
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringContaining('BugTrack.init'));
  });

  it.each([false, { client: false, server: false }])(
    "doesn't inject any init script if `enabled` is generally false (`%s`)",
    async enabled => {
      const integration = bugtrackAstro({ enabled });

      expect(integration.hooks['astro:config:setup']).toBeDefined();
      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

      expect(injectScript).toHaveBeenCalledTimes(0);
    },
  );

  it('injects client and server init scripts from custom paths', async () => {
    const integration = bugtrackAstro({
      clientInitPath: 'my-client-init-path.js',
      serverInitPath: 'my-server-init-path.js',
    });

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

    expect(injectScript).toHaveBeenCalledTimes(2);
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringMatching(/^import ".*\/my-client-init-path.js"/));
    expect(getServerInit(updateConfig)).toMatch(/^import ".*\/my-server-init-path.js"/);
  });

  it.each(['server', 'hybrid'])('adds middleware by default if in %s mode', async mode => {
    const integration = bugtrackAstro({});
    const addMiddleware = vi.fn();
    const updateConfig = vi.fn();
    const injectScript = vi.fn();

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      // @ts-expect-error - we only need to pass what we actually use
      config: { output: mode },
      addMiddleware,
      updateConfig,
      injectScript,
    });

    expect(addMiddleware).toHaveBeenCalledTimes(1);
    expect(addMiddleware).toHaveBeenCalledWith({
      order: 'pre',
      entrypoint: 'virtual:@bugtrack/astro/middleware',
    });
  });

  it('keeps the default middleware entrypoint for the Cloudflare Workers adapter', async () => {
    const addMiddleware = vi.fn();
    const setup = bugtrackAstro({ serverInitPath: 'my-server-init-path.js' }).hooks['astro:config:setup'] as (
      params: unknown,
    ) => Promise<void>;

    await setup({
      ...baseConfigHookObject,
      config: { output: 'server', adapter: { name: '@astrojs/cloudflare' } },
      addMiddleware,
      updateConfig,
      injectScript,
    });

    expect(addMiddleware).toHaveBeenCalledWith({ order: 'pre', entrypoint: '@bugtrack/astro/middleware' });
    expect(getServerInit(updateConfig)).toContain('my-server-init-path.js');
  });

  it('runs the server init once, from SSR pages and the middleware alike, so requests that render no page find a client', async () => {
    const integration = bugtrackAstro({});
    const updateConfig = vi.fn();
    const injectScript = vi.fn();

    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    await integration.hooks['astro:config:setup']({
      // @ts-expect-error - we only need to pass what we actually use
      config: { output: 'server' },
      addMiddleware: vi.fn(),
      updateConfig,
      injectScript,
    });

    const plugin = updateConfig.mock.calls
      .flatMap(([viteConfig]) => viteConfig.vite?.plugins ?? [])
      .find(plugin => plugin?.name === 'bugtrack-astro-server-init');
    const serverInitImport = 'import "virtual:@bugtrack/astro/server-init";\n';

    expect(injectScript).toHaveBeenCalledWith('page-ssr', serverInitImport);
    expect(plugin.load(plugin.resolveId('virtual:@bugtrack/astro/middleware'))).toBe(
      `${serverInitImport}export { onRequest } from "@bugtrack/astro/middleware";\n`,
    );
    expect(getServerInit(updateConfig)).toContain('BugTrack.init');
  });

  it.each([{ output: 'static' }, { output: undefined }])(
    "doesn't add middleware if in static mode (config %s)",
    async (config: any) => {
      const integration = bugtrackAstro({});
      const addMiddleware = vi.fn();
      const updateConfig = vi.fn();
      const injectScript = vi.fn();

      expect(integration.hooks['astro:config:setup']).toBeDefined();
      // @ts-expect-error - the hook exists and we only need to pass what we actually use
      await integration.hooks['astro:config:setup']({
        config,
        addMiddleware,
        updateConfig,
        injectScript,
      });

      expect(addMiddleware).toHaveBeenCalledTimes(0);
    },
  );

  describe('auto-instrumentation of the request handler', () => {
    async function runSetup(options: BugTrackOptions): Promise<ReturnType<typeof vi.fn>> {
      const addMiddleware = vi.fn();
      const setup = bugtrackAstro(options).hooks['astro:config:setup'] as (params: unknown) => Promise<void>;
      await setup({
        ...baseConfigHookObject,
        config: { output: 'server' },
        addMiddleware,
        updateConfig: vi.fn(),
        injectScript: vi.fn(),
      });
      return addMiddleware;
    }

    it.each<[string, BugTrackOptions, boolean]>([
      ['`autoInstrument: true`', { autoInstrument: true }, true],
      ['`autoInstrument: { requestHandler: true }`', { autoInstrument: { requestHandler: true } }, true],
      ['`autoInstrument: false`', { autoInstrument: false }, false],
      ['`autoInstrument: { requestHandler: false }`', { autoInstrument: { requestHandler: false } }, false],
      ['the deprecated option', { autoInstrumentation: { requestHandler: false } }, false],
      [
        '`autoInstrument` over the deprecated option',
        { autoInstrument: { requestHandler: true }, autoInstrumentation: { requestHandler: false } },
        true,
      ],
      [
        '`autoInstrument: true` over the deprecated option',
        { autoInstrument: true, autoInstrumentation: { requestHandler: false } },
        true,
      ],
      [
        '`autoInstrument: {}` over the deprecated option',
        { autoInstrument: {}, autoInstrumentation: { requestHandler: false } },
        true,
      ],
      [
        '`autoInstrument: false` over the deprecated option',
        { autoInstrument: false, autoInstrumentation: { requestHandler: true } },
        false,
      ],
    ])('adds the middleware or not with %s', async (_name, options, addsMiddleware) => {
      const addMiddleware = await runSetup(options);

      expect(addMiddleware).toHaveBeenCalledTimes(addsMiddleware ? 1 : 0);
    });

    it('warns that `autoInstrumentation.requestHandler` is ignored with `autoInstrument`', async () => {
      await runSetup({ autoInstrument: true, autoInstrumentation: { requestHandler: false } });

      expect(warnOnIgnoredAutoInstrumentOption).toHaveBeenCalledWith(
        'autoInstrumentation.requestHandler',
        'autoInstrument.requestHandler',
        expect.any(Function),
      );
    });

    it.each<[BugTrackOptions]>([[{ autoInstrumentation: { requestHandler: false } }], [{ autoInstrument: false }]])(
      'does not warn with only one of the options: %j',
      async options => {
        await runSetup(options);

        expect(warnOnIgnoredAutoInstrumentOption).not.toHaveBeenCalled();
      },
    );
  });

  it("doesn't add middleware if the SDK is disabled", () => {
    const integration = bugtrackAstro({ enabled: false });
    const addMiddleware = vi.fn();
    const updateConfig = vi.fn();
    const injectScript = vi.fn();

    expect(integration.hooks['astro:config:setup']).toBeDefined();
    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    integration.hooks['astro:config:setup']({
      // @ts-expect-error - we only need to pass what we actually use
      config: { output: 'server' },
      addMiddleware,
      updateConfig,
      injectScript,
    });

    expect(addMiddleware).toHaveBeenCalledTimes(0);
  });
});

describe('_getUpdatedSourceMapSettings', () => {
  let astroConfig: Omit<AstroConfig, 'vite'> & { vite: { build: { sourcemap?: any } } };
  let bugtrackOptions: BugTrackOptions;
  let logger: AstroIntegrationLogger;

  beforeEach(() => {
    astroConfig = { vite: { build: {} } } as Omit<AstroConfig, 'vite'> & { vite: { build: { sourcemap?: any } } };
    bugtrackOptions = { org: 'my-org', project: 'my-project' };
    logger = {
      info: vi.fn(),
      warn: vi.fn(),
    } as unknown as AstroIntegrationLogger;
  });

  it('should keep explicitly disabled source maps disabled', () => {
    astroConfig.vite.build.sourcemap = false;
    const result = _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    expect(result.previousUserSourceMapSetting).toBe('disabled');
    expect(result.updatedSourceMapSetting).toBe(false);
  });

  it('should keep explicitly enabled source maps enabled', () => {
    const cases = [
      { sourcemap: true, expected: true },
      { sourcemap: 'hidden', expected: 'hidden' },
      { sourcemap: 'inline', expected: 'inline' },
    ];

    cases.forEach(({ sourcemap, expected }) => {
      astroConfig.vite.build.sourcemap = sourcemap;
      const result = _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
      expect(result.previousUserSourceMapSetting).toBe('enabled');
      expect(result.updatedSourceMapSetting).toBe(expected);
    });
  });

  it.each([
    [{ rollupOptions: { output: { sourcemap: true } } }, 'enabled'],
    [{ rolldownOptions: { output: [{ sourcemap: 'hidden' }, { sourcemap: false }] } }, 'enabled'],
    [{ rollupOptions: { output: { sourcemap: false } } }, 'disabled'],
  ] as const)('keeps the output options %j as a user setting', (build, expected) => {
    astroConfig = { vite: { build } } as unknown as typeof astroConfig;
    const result = _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    expect(result.previousUserSourceMapSetting).toBe(expected);
    expect(result.updatedSourceMapSetting).toBeUndefined();
  });

  it('should enable "hidden" source maps when unset', () => {
    astroConfig.vite.build.sourcemap = undefined;
    const result = _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    expect(result.previousUserSourceMapSetting).toBe('unset');
    expect(result.updatedSourceMapSetting).toBe('hidden');
  });

  it.each([
    [{ upload: false }, undefined],
    [{ injectDebugIds: false }, undefined],
    [{ delete: true }, 'hidden'],
    [{ delete: false }, 'hidden'],
    [{ upload: false, delete: false }, 'hidden'],
    [{ upload: false, delete: true }, undefined],
    [{ injectDebugIds: false, delete: false }, undefined],
    [{ upload: true }, 'hidden'],
    [{ disable: 'disable-upload' }, 'hidden'],
  ] as const)('with unset source maps and %j it returns %s', (sourcemaps, expected) => {
    const result = _getUpdatedSourceMapSettings(astroConfig, { ...bugtrackOptions, sourcemaps }, logger);
    expect(result.previousUserSourceMapSetting).toBe('unset');
    expect(result.updatedSourceMapSetting).toBe(expected);
  });

  it.each<[BugTrackOptions, 'hidden' | undefined]>([
    [{ project: 'my-project' }, undefined],
    [{ org: 'my-org' }, undefined],
    [{ project: 'my-project', authToken: 'btk_token' }, 'hidden'],
    [{ org: 'my-org', project: ['my-project'] }, 'hidden'],
    [{ project: 'my-project', sourcemaps: { delete: false } }, 'hidden'],
    [{ project: 'my-project', sourcemaps: { disable: 'disable-upload' } }, 'hidden'],
  ])('with unset source maps and the options %j it returns %s', (options, expected) => {
    const result = _getUpdatedSourceMapSettings(astroConfig, options, logger);
    expect(result.updatedSourceMapSetting).toBe(expected);
  });

  it('returns undefined for unset source maps without an auth token', () => {
    vi.stubEnv('BUGTRACK_AUTH_TOKEN', '');
    const result = _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    vi.unstubAllEnvs();
    expect(result.updatedSourceMapSetting).toBeUndefined();
  });

  it('should log warnings and messages when debug is enabled', () => {
    bugtrackOptions = { debug: true };

    astroConfig.vite.build.sourcemap = false;
    _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Source map generation is currently disabled'));
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('This setting is either a default setting or was explicitly set in your configuration.'),
    );

    astroConfig.vite.build.sourcemap = 'hidden';
    _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('BugTrack will keep this source map setting'));
  });

  it('should show short warnings debug is disabled', () => {
    bugtrackOptions = { debug: false };

    astroConfig.vite.build.sourcemap = false;
    _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.warn).toHaveBeenCalledWith('Source map generation is disabled in your Astro configuration.');

    astroConfig.vite.build.sourcemap = 'hidden';
    _getUpdatedSourceMapSettings(astroConfig, bugtrackOptions, logger);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.info).not.toHaveBeenCalled();
  });
});
