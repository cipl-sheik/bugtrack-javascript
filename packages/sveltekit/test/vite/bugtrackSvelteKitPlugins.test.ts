import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { Plugin } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as bundlerPluginsVite from '@bugtrack/bundler-plugins/vite';
import * as autoInstrument from '../../src/vite/autoInstrument';
import { generateVitePluginOptions, bugtrackSvelteKit } from '../../src/vite/bugtrackVitePlugins';
import * as sourceMaps from '../../src/vite/sourceMaps';
import type { CustomBugTrackVitePluginOptions, BugTrackSvelteKitPluginOptions } from '../../src/vite/types';

vi.mock('fs', async () => {
  const actual = await vi.importActual('fs');
  return {
    ...actual,
    promises: {
      // @ts-expect-error this also exists, I promise!
      ...actual.promises,
      readFile: vi.fn().mockReturnValue('foo'),
    },
  };
});

// Stub the orchestrion plugin so these stay pure wiring tests (no apm code transformer pulled in).
// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionVite = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'bugtrack-orchestrion-disabled' : 'bugtrack-orchestrion-vite',
}));
vi.mock('@bugtrack/server-utils/orchestrion/vite', () => ({
  bugtrackOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionVite(options),
}));

vi.spyOn(console, 'log').mockImplementation(() => {
  /* noop */
});
const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
  /* noop */
});

function getBugTrackSvelteKitPlugins(options?: Parameters<typeof bugtrackSvelteKit>[0]): Promise<Plugin[]> {
  return bugtrackSvelteKit({
    ...options,
  });
}

describe('bugtrackSvelteKit()', () => {
  it('warns when the removed `unstable_bugtrackVitePluginOptions` is still set', async () => {
    consoleWarnSpy.mockClear();

    await getBugTrackSvelteKitPlugins({
      // @ts-expect-error - removed in v11, but JS configs get no type checking
      unstable_bugtrackVitePluginOptions: { org: 'other-org' },
    });

    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('unstable_bugtrackVitePluginOptions'));
  });

  // Asserts on the message rather than the call count: SvelteKit emits unrelated build warnings.
  it('does not warn for a config without removed options', async () => {
    consoleWarnSpy.mockClear();

    await getBugTrackSvelteKitPlugins({ org: 'my-org' });

    expect(consoleWarnSpy).not.toHaveBeenCalledWith(expect.stringContaining('unstable_'));
  });

  it('returns an array of Vite plugins', async () => {
    const plugins = await getBugTrackSvelteKitPlugins();

    expect(plugins).toBeInstanceOf(Array);
    // 1 kit config resolver + 1 browser-tracing variant resolver + 1 OpenTelemetry API resolver
    // + 1 tunnel base path plugin + 1 auto instrument plugin
    // + 1 orchestrion plugin + 1 build flag plugin + 1 global values injection plugin + 1 modified main plugin
    // + 1 module versions plugin + 1 debug ID plugin + 1 release injection plugin + 3 custom plugins
    expect(plugins).toHaveLength(15);
  });

  it('returns the custom bugtrack source maps upload plugin, unmodified sourcemaps plugins and the auto-instrument plugin by default', async () => {
    const plugins = await getBugTrackSvelteKitPlugins();
    const pluginNames = plugins.map(plugin => plugin.name);
    expect(pluginNames).toEqual([
      // kit config resolver (must come first so later plugins can await the resolved config):
      'bugtrack-sveltekit-kit-config-resolver',
      // browser-tracing variant resolver:
      'bugtrack-sveltekit-browser-tracing-variant',
      // OpenTelemetry API resolver:
      'bugtrack-sveltekit-opentelemetry-api',
      // tunnel base path plugin:
      'bugtrack-sveltekit-tunnel-base-path',
      // auto instrument plugin:
      'bugtrack-auto-instrumentation',
      // orchestrion build-time instrumentation plugin:
      'bugtrack-orchestrion-vite',
      // build flag plugin:
      'bugtrack-sveltekit-build-flag',
      // global values injection plugin:
      'bugtrack-sveltekit-global-values-injection-plugin',
      // modified main plugin (writeBundle deferred to closeBundle):
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
      // release injection plugin (replaces the bundler plugin's build-time injection):
      'bugtrack-sveltekit-release-injection-plugin',
      'bugtrack-sveltekit-update-source-map-setting-plugin',
      'bugtrack-sveltekit-files-to-delete-after-upload-setting-plugin',
      // custom source maps plugin (sorcery flattening + deferred upload):
      'bugtrack-sveltekit-debug-id-upload-plugin',
    ]);
  });

  it('only adds the bundler plugin for module versions if autoUploadSourceMaps is `false`', async () => {
    const makePluginSpy = vi.spyOn(sourceMaps, 'makeCustomBugTrackVitePlugins');
    makePluginSpy.mockClear();

    const plugins = await getBugTrackSvelteKitPlugins({ autoUploadSourceMaps: false });

    expect(makePluginSpy).not.toHaveBeenCalled();
    expect(plugins.map(plugin => plugin.name)).toEqual([
      'bugtrack-sveltekit-kit-config-resolver',
      'bugtrack-sveltekit-browser-tracing-variant',
      'bugtrack-sveltekit-opentelemetry-api',
      'bugtrack-sveltekit-tunnel-base-path',
      'bugtrack-auto-instrumentation',
      'bugtrack-orchestrion-vite',
      'bugtrack-sveltekit-build-flag',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
    ]);
  });

  it('turns off everything but module versions in the bundler plugin if autoUploadSourceMaps is `false`', async () => {
    const bugtrackVitePluginSpy = vi.spyOn(bundlerPluginsVite, 'bugtrackVitePlugin');
    bugtrackVitePluginSpy.mockClear();

    await getBugTrackSvelteKitPlugins({ autoUploadSourceMaps: false, debug: true });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith({
      debug: true,
      telemetry: false,
      sourcemaps: { upload: false, injectDebugIds: false },
      release: { inject: false, create: false, finalize: false, setCommits: false, deploy: false },
    });
  });

  it("doesn't return the bugtrack source maps plugins if `NODE_ENV` is development", async () => {
    const previousEnv = process.env.NODE_ENV;

    process.env.NODE_ENV = 'development';
    const plugins = await getBugTrackSvelteKitPlugins({ autoUploadSourceMaps: true, autoInstrument: true });
    const instrumentPlugin = plugins[4];

    expect(plugins).toHaveLength(8); // kit config resolver + browser-tracing variant resolver + OpenTelemetry API resolver + tunnel base path + auto instrument + orchestrion + build flag + global values injection
    expect(instrumentPlugin?.name).toEqual('bugtrack-auto-instrumentation');

    process.env.NODE_ENV = previousEnv;
  });

  it("doesn't return the auto instrument plugin if autoInstrument is `false`", async () => {
    const plugins = await getBugTrackSvelteKitPlugins({ autoInstrument: false });
    const pluginNames = plugins.map(plugin => plugin.name);
    expect(plugins).toHaveLength(14); // kit config resolver + browser-tracing variant resolver + OpenTelemetry API resolver + tunnel base path + orchestrion + build flag + global values injection + 1 modified main plugin + 1 module versions plugin + 1 debug ID plugin + 1 release injection plugin + 3 custom plugins
    expect(pluginNames).not.toContain('bugtrack-auto-instrumentation');
  });

  it('adds the orchestrion plugin by default', async () => {
    const plugins = await getBugTrackSvelteKitPlugins();
    expect(plugins.map(plugin => plugin.name)).toContain('bugtrack-orchestrion-vite');
  });

  it('adds an inert orchestrion plugin when `buildTimeInstrumentation` is `false`', async () => {
    orchestrionVite.mockClear();
    const plugins = await getBugTrackSvelteKitPlugins({ buildTimeInstrumentation: false });
    const pluginNames = plugins.map(plugin => plugin.name);
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: false });
    expect(pluginNames).toContain('bugtrack-orchestrion-disabled');
    expect(pluginNames).not.toContain('bugtrack-orchestrion-vite');
  });

  it('adds the orchestrion plugin with the same options regardless of adapter', async () => {
    orchestrionVite.mockClear();
    const plugins = await getBugTrackSvelteKitPlugins({ adapter: 'cloudflare' });
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
    expect(plugins.map(plugin => plugin.name)).toContain('bugtrack-orchestrion-vite');

    orchestrionVite.mockClear();
    await getBugTrackSvelteKitPlugins({ adapter: 'node' });
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
  });

  it('passes user-specified vite plugin options to the custom bugtrack source maps plugin', async () => {
    const makePluginSpy = vi.spyOn(sourceMaps, 'makeCustomBugTrackVitePlugins');
    await getBugTrackSvelteKitPlugins({
      debug: true,
      sourcemaps: {
        assets: ['foo/*.js'],
        ignore: ['bar/*.js'],
        filesToDeleteAfterUpload: ['baz/*.js'],
      },
      autoInstrument: false,
      adapter: 'vercel',
    });

    expect(makePluginSpy).toHaveBeenCalledWith(
      {
        autoInstrument: false,
        debug: true,
        sourcemaps: {
          assets: ['foo/*.js'],
          ignore: ['bar/*.js'],
          filesToDeleteAfterUpload: ['baz/*.js'],
        },
      },
      { getAdapterOutputDir: expect.any(Function), getKitConfig: expect.any(Function) },
    );
  });

  it('passes user-specified vite plugin options to the custom bugtrack source maps plugin', async () => {
    const makePluginSpy = vi.spyOn(sourceMaps, 'makeCustomBugTrackVitePlugins');
    await getBugTrackSvelteKitPlugins({
      debug: true,
      org: 'my-org',
      sourcemaps: {
        assets: ['nope/*.js'],
        filesToDeleteAfterUpload: ['baz/*.js'],
      },
      release: {
        inject: false,
        name: '2.0.0',
        setCommits: {
          auto: true,
        },
      },
      headers: {
        'X-My-Header': 'foo',
      },
      autoInstrument: false,
      adapter: 'vercel',
    });

    expect(makePluginSpy).toHaveBeenCalledWith(
      {
        autoInstrument: false,
        debug: true,
        org: 'my-org',
        sourcemaps: {
          assets: ['nope/*.js'],
          filesToDeleteAfterUpload: ['baz/*.js'],
        },
        release: {
          inject: false,
          name: '2.0.0',
          setCommits: {
            auto: true,
          },
        },
        headers: {
          'X-My-Header': 'foo',
        },
      },
      { getAdapterOutputDir: expect.any(Function), getKitConfig: expect.any(Function) },
    );
  });

  it('passes user-specified options to the auto instrument plugin', async () => {
    const makePluginSpy = vi.spyOn(autoInstrument, 'makeAutoInstrumentationPlugin');
    const plugins = await getBugTrackSvelteKitPlugins({
      debug: true,
      autoInstrument: {
        load: true,
        serverLoad: false,
      },
      // just to ignore the source maps plugin:
      autoUploadSourceMaps: false,
    });
    const plugin = plugins[4]!;

    expect(plugin.name).toEqual('bugtrack-auto-instrumentation');
    expect(makePluginSpy).toHaveBeenCalledWith({
      debug: true,
      load: true,
      serverLoad: false,
      getKitConfig: expect.any(Function),
    });
  });

  it('keeps the default of the auto instrument targets that the option does not name', async () => {
    const makePluginSpy = vi.spyOn(autoInstrument, 'makeAutoInstrumentationPlugin');
    await getBugTrackSvelteKitPlugins({ autoInstrument: { serverLoad: false }, autoUploadSourceMaps: false });

    expect(makePluginSpy).toHaveBeenCalledWith({
      debug: false,
      load: true,
      serverLoad: false,
      getKitConfig: expect.any(Function),
    });
  });
});

describe('OpenTelemetry API resolver plugin', () => {
  // Kit's own SSR config: `@opentelemetry/api` is external.
  async function getResolver(
    kitVersion: string,
    resolveConfig: { noExternal: string[] | true; external: string[] | true } = {
      noExternal: [],
      external: ['@opentelemetry/api'],
    },
  ) {
    const plugins = await getBugTrackSvelteKitPlugins({ autoUploadSourceMaps: false });
    const plugin = plugins.find(p => p.name === 'bugtrack-sveltekit-opentelemetry-api')!;

    const kitPackageJson = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bugtrack-kit-')), 'package.json');
    fs.writeFileSync(kitPackageJson, JSON.stringify({ version: kitVersion }));
    const context = {
      resolve: vi.fn(async (id: string) =>
        id === '@bugtrack/sveltekit/opentelemetry-api'
          ? { id: '/app/node_modules/@bugtrack/sveltekit/build/esm/opentelemetryApi.js' }
          : { id: kitPackageJson },
      ),
      environment: { config: { resolve: resolveConfig } },
    };

    const resolveId = (id: string, importer: string | undefined, ssr = true) =>
      // @ts-expect-error - minimal plugin context
      plugin.resolveId.call(context, id, importer, { ssr });

    return { plugin, resolveId };
  }

  it('only applies to builds', async () => {
    const { plugin } = await getResolver('3.0.0');
    expect(plugin.apply).toBe('build');
  });

  it('redirects `@opentelemetry/api` to the external re-export on SvelteKit 3', async () => {
    const { resolveId } = await getResolver('3.0.0-next.28');

    await expect(resolveId('@opentelemetry/api', '/app/node_modules/@sveltejs/kit/src/instance.js')).resolves.toEqual({
      id: '@bugtrack/sveltekit/opentelemetry-api',
      external: true,
    });
  });

  it('bundles the re-export when the environment bundles everything (adapter-cloudflare 9)', async () => {
    const { resolveId } = await getResolver('3.0.0', { noExternal: true, external: [] });

    await expect(resolveId('@opentelemetry/api', '/app/node_modules/@sveltejs/kit/src/instance.js')).resolves.toEqual({
      id: '/app/node_modules/@bugtrack/sveltekit/build/esm/opentelemetryApi.js',
    });
  });

  it('keeps the re-export external when Kit still externalizes `@opentelemetry/api` (adapter-cloudflare 8)', async () => {
    const { resolveId } = await getResolver('3.0.0', { noExternal: true, external: ['@opentelemetry/api'] });

    await expect(resolveId('@opentelemetry/api', '/app/node_modules/@sveltejs/kit/src/instance.js')).resolves.toEqual({
      id: '@bugtrack/sveltekit/opentelemetry-api',
      external: true,
    });
  });

  it('leaves `@opentelemetry/api` alone on SvelteKit 2', async () => {
    const { resolveId } = await getResolver('2.70.2');

    await expect(resolveId('@opentelemetry/api', '/app/src/instrumentation.server.js')).resolves.toBeNull();
  });

  it('leaves client builds, other ids and the re-export itself alone', async () => {
    const { resolveId } = await getResolver('3.0.0');

    await expect(resolveId('@opentelemetry/api', '/app/src/hooks.client.js', false)).resolves.toBeNull();
    await expect(
      resolveId('@opentelemetry/api/experimental', '/app/src/instrumentation.server.js'),
    ).resolves.toBeNull();
    await expect(
      resolveId('@opentelemetry/api', '/app/node_modules/@bugtrack/sveltekit/build/esm/opentelemetryApi.js'),
    ).resolves.toBeNull();
  });
});

describe('build flag plugin', () => {
  type HookHandler = (...args: unknown[]) => void;
  type BuildFlagPlugin = {
    enforce: string;
    config: HookHandler;
    configResolved: HookHandler;
    closeBundle: { order: string; sequential: boolean; handler: HookHandler };
    buildApp: { order: string; handler: HookHandler };
  };

  beforeEach(() => {
    vi.stubEnv('_BUGTRACK_SVELTEKIT_BUILDING', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function startBuild(resolvedConfig: { builder?: object; build: { ssr?: boolean; watch?: object | null } }) {
    const plugins = await getBugTrackSvelteKitPlugins({ autoUploadSourceMaps: false });
    const plugin = plugins.find(p => p.name === 'bugtrack-sveltekit-build-flag') as unknown as BuildFlagPlugin;

    plugin.config({}, { command: 'build', mode: 'production' });
    plugin.configResolved(resolvedConfig);

    return plugin;
  }

  it('sets `_BUGTRACK_SVELTEKIT_BUILDING` so the prerender worker inherits it', async () => {
    await startBuild({ build: { ssr: true } });

    expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBe('true');
  });

  it("runs its hooks after SvelteKit's", async () => {
    const plugin = await startBuild({ build: { ssr: true } });

    expect(plugin.enforce).toBe('post');
    expect(plugin.closeBundle).toMatchObject({ order: 'post', sequential: true });
    expect(plugin.buildApp).toMatchObject({ order: 'post' });
  });

  describe('Kit 2 (no app builder)', () => {
    it('removes the flag after the SSR build', async () => {
      const plugin = await startBuild({ build: { ssr: true } });

      // Vite 7+ calls `buildApp` hooks before the legacy build even starts
      plugin.buildApp.handler();
      expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBe('true');

      plugin.closeBundle.handler();
      expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBeUndefined();
    });

    it("keeps the flag after Kit's nested client build", async () => {
      const plugin = await startBuild({ build: { ssr: false } });

      plugin.closeBundle.handler();

      expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBe('true');
    });
  });

  describe('Kit 3 (app builder)', () => {
    it('removes the flag after all `buildApp` hooks ran', async () => {
      const plugin = await startBuild({ builder: {}, build: { ssr: true } });

      plugin.closeBundle.handler();
      expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBe('true');

      plugin.buildApp.handler();
      expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBeUndefined();
    });
  });

  it.each([
    ['Kit 2', {}],
    ['Kit 3', { builder: {} }],
  ])('keeps the flag in watch mode (%s)', async (_, config) => {
    const plugin = await startBuild({ ...config, build: { ssr: true, watch: {} } });

    plugin.closeBundle.handler();
    plugin.buildApp.handler();

    expect(process.env._BUGTRACK_SVELTEKIT_BUILDING).toBe('true');
  });
});

describe('generateVitePluginOptions', () => {
  it('returns null if no relevant options are provided', () => {
    const options: BugTrackSvelteKitPluginOptions = {};
    const result = generateVitePluginOptions(options);
    expect(result).toBeNull();
  });

  it('passes applicationKey through to vite plugin options', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      applicationKey: 'my-app-key',
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expect.objectContaining({ applicationKey: 'my-app-key' }));

    process.env.NODE_ENV = originalEnv;
  });

  it('uses default `debug` value if only default options are provided', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production'; // Ensure we're not in development mode

    const options: BugTrackSvelteKitPluginOptions = { autoUploadSourceMaps: true, autoInstrument: true, debug: false };
    const expected: CustomBugTrackVitePluginOptions = {
      autoInstrument: true,
      debug: false,
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expected);

    process.env.NODE_ENV = originalEnv;
  });

  it('applies user-defined source maps options', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production'; // Ensure we're not in development mode

    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      authToken: 'token',
      org: 'org',
      project: 'project',
      sourcemaps: {
        assets: ['foo/*.js'],
      },
    };
    const expected: CustomBugTrackVitePluginOptions = {
      authToken: 'token',
      org: 'org',
      project: 'project',
      sourcemaps: {
        assets: ['foo/*.js'],
      },
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expected);

    process.env.NODE_ENV = originalEnv;
  });

  it('passes release options through', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production'; // Ensure we're not in development mode

    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      release: {
        name: '2.0.0',
        setCommits: {
          auto: true,
        },
      },
    };
    const expected: CustomBugTrackVitePluginOptions = {
      release: {
        name: '2.0.0',
        setCommits: {
          auto: true,
        },
      },
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expected);

    process.env.NODE_ENV = originalEnv;
  });

  it("handles the debug option and doesn't forward the adapter", () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production'; // Ensure we're not in development mode

    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      adapter: 'vercel',
      debug: true,
      authToken: 'token',
      org: 'org',
      project: 'project',
    };
    // The adapter is resolved through the kit config resolver, not forwarded to the Vite plugin
    const expected: CustomBugTrackVitePluginOptions = {
      authToken: 'token',
      org: 'org',
      project: 'project',
      debug: true,
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expected);

    process.env.NODE_ENV = originalEnv;
  });

  it.each([{ autoUploadSourceMaps: false }, {}])(
    'switches the source map handling off when only bundleSizeOptimizations add the plugin (%j)',
    options => {
      const result = generateVitePluginOptions({
        ...options,
        bundleSizeOptimizations: { excludeDebugStatements: true },
      });

      expect(result).toEqual({
        bundleSizeOptimizations: { excludeDebugStatements: true },
        sourcemaps: { upload: false, injectDebugIds: false },
      });
    },
  );

  it('applies bundleSizeOptimizations AND source maps options when both are set', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production'; // Ensure we're not in development mode

    const options: BugTrackSvelteKitPluginOptions = {
      bundleSizeOptimizations: {
        excludeTracing: true,
        excludeReplayWorker: true,
        excludeDebugStatements: false,
      },
      autoUploadSourceMaps: true,
      authToken: 'token',
      org: 'org',
      project: 'project',
      sourcemaps: {
        assets: ['foo/*.js'],
      },
    };
    const expected = {
      bundleSizeOptimizations: {
        excludeTracing: true,
        excludeReplayWorker: true,
        excludeDebugStatements: false,
      },
      authToken: 'token',
      org: 'org',
      project: 'project',
      sourcemaps: {
        assets: ['foo/*.js'],
      },
    };
    const result = generateVitePluginOptions(options);
    expect(result).toEqual(expected);

    process.env.NODE_ENV = originalEnv;
  });

  it('maps `bugtrackUrl` to the plugin`s `url` option', () => {
    const result = generateVitePluginOptions({
      autoUploadSourceMaps: true,
      bugtrackUrl: 'https://my.bugtrack.io',
    });

    expect(result?.url).toBe('https://my.bugtrack.io');
  });

  it('passes sourcemap settings through untouched', () => {
    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      sourcemaps: {
        assets: ['root/*.js'],
        ignore: ['root/ignore/*.js'],
        filesToDeleteAfterUpload: ['root/delete/*.js'],
      },
    };

    const result = generateVitePluginOptions(options);

    expect(result?.sourcemaps).toEqual({
      assets: ['root/*.js'],
      ignore: ['root/ignore/*.js'],
      filesToDeleteAfterUpload: ['root/delete/*.js'],
    });
  });

  it('passes all top-level settings through to the plugin options', () => {
    const options: BugTrackSvelteKitPluginOptions = {
      autoUploadSourceMaps: true,
      org: 'root-org',
      project: 'root-project',
      authToken: 'root-token',
      telemetry: true,
      bugtrackUrl: 'https://root.bugtrack.io',
      debug: false,
      sourcemaps: {
        assets: ['root/*.js'],
        ignore: ['root/ignore/*.js'],
      },
      release: {
        name: 'root-1.0.0',
        inject: false,
      },
    };

    const result = generateVitePluginOptions(options);

    expect(result).toEqual({
      org: 'root-org',
      project: 'root-project',
      authToken: 'root-token',
      telemetry: true,
      url: 'https://root.bugtrack.io',
      sourcemaps: {
        assets: ['root/*.js'],
        ignore: ['root/ignore/*.js'],
      },
      release: {
        name: 'root-1.0.0',
        inject: false,
      },
      debug: false,
    });
  });
});
