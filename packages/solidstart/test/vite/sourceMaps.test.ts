import type { BugTrackVitePluginApi, BugTrackVitePluginInternalOptions } from '@bugtrack/bundler-plugins/vite';
import { escapeStringForRegex } from '@bugtrack/core';
import type { Plugin, UserConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bugtrackSolidStart } from '../../src/vite/bugtrackSolidStart';
import { bugtrackSolidStartVite } from '../../src/vite/bugtrackSolidStartVite';
import type { SourceMapState } from '../../src/vite/sourceMaps';
import {
  getUpdatedSourceMapSettings,
  makeAddBugTrackVitePlugin,
  makeAddBugTrackVitePluginSolidStart2,
  makeEnableSourceMapsVitePlugin,
} from '../../src/vite/sourceMaps';

let lastPluginOptions: BugTrackVitePluginInternalOptions | undefined;

/** What the options returned when the mocked BugTrack plugin's `config` hook ran. */
let optionsAtBugTrackConfigHook: { deletion?: boolean; sdkDelete?: boolean } | undefined;

const bugtrackVitePluginSpy = vi.fn((options: BugTrackVitePluginInternalOptions): Plugin[] => {
  lastPluginOptions = options;
  return [
    {
      name: 'bugtrack-vite-debug-id-upload-plugin',
      config() {
        optionsAtBugTrackConfigHook = { deletion: getDeleteOption(), sdkDelete: getSdkDeleteOption() };
      },
    },
  ];
});

/** Runs each plugin's `config` hook in order over one config, merging `build` the way Vite does. */
function runConfigHooks(plugins: Plugin[], config: UserConfig): UserConfig {
  for (const plugin of plugins) {
    const hook = plugin.config;
    const handler = typeof hook === 'function' ? hook : hook?.handler;
    const contributed = handler?.call({} as never, config, { command: 'build', mode: 'production' }) as
      | UserConfig
      | undefined;
    if (contributed?.build) {
      config.build = { ...config.build, ...contributed.build };
    }
  }
  return config;
}

/** The plugin's delete value without `sourcemaps.delete`: the user's value wins over the SDK's. */
function getDeleteOption(environment?: string): boolean | undefined {
  return lastPluginOptions?.sourcemaps?.deleteSourcemapsAfterUpload ?? getSdkDeleteOption(environment);
}

function getSdkDeleteOption(environment?: string): boolean | undefined {
  const value = lastPluginOptions?.sourcemaps?.sdkDeleteSourceMaps;
  return typeof value === 'function' ? value(environment) : value;
}

vi.mock('@bugtrack/bundler-plugins/vite', async () => {
  const original = (await vi.importActual('@bugtrack/bundler-plugins/vite')) as any;

  return {
    ...original,
    bugtrackVitePlugin: (options: BugTrackVitePluginInternalOptions) => bugtrackVitePluginSpy(options),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  optionsAtBugTrackConfigHook = undefined;
});

describe('makeSourceMapsVitePlugin()', () => {
  it('returns a plugin to set `sourcemaps` to `true`', () => {
    const sourceMapsConfigPlugins = makeEnableSourceMapsVitePlugin({});
    const enableSourceMapPlugin = sourceMapsConfigPlugins[0];

    expect(enableSourceMapPlugin?.name).toEqual('bugtrack-solidstart-update-source-map-setting');
    expect(enableSourceMapPlugin?.apply).toEqual('build');
    expect(enableSourceMapPlugin?.enforce).toEqual('post');
    expect(enableSourceMapPlugin?.config).toEqual(expect.any(Function));

    expect(sourceMapsConfigPlugins).toHaveLength(1);
  });

  // Vite concatenates arrays when merging, so echoing the config back duplicates the user's arrays.
  it('contributes only the source map setting, not the whole config back', () => {
    const plugin = makeEnableSourceMapsVitePlugin({})[0]!;
    const hook = plugin.config;
    const handler = typeof hook === 'function' ? hook : hook?.handler;

    const contributed = handler?.call(
      {} as never,
      { optimizeDeps: { include: ['x'] } },
      {
        command: 'build',
        mode: 'production',
      },
    );

    expect(contributed).toEqual({ build: { sourcemap: 'hidden' } });
  });

  it('records that it enabled source maps', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: false };

    runConfigHooks(makeEnableSourceMapsVitePlugin({}, state), {});

    expect(state.sdkEnabledSourceMaps).toBe(true);
  });

  it.each([['hidden'], ['inline'], [true], [false]] as const)(
    'does not record a `%s` setting the user made',
    setting => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(console, 'log').mockImplementation(() => undefined);
      const state: SourceMapState = { sdkEnabledSourceMaps: true };

      runConfigHooks(makeEnableSourceMapsVitePlugin({}, state), { build: { sourcemap: setting } });

      expect(state.sdkEnabledSourceMaps).toBe(false);
    },
  );
});

describe('makeAddBugTrackVitePlugin()', () => {
  it('passes user-specified vite plugin options to vite plugin', () => {
    makeAddBugTrackVitePlugin({
      org: 'my-org',
      authToken: 'my-token',
      applicationKey: 'my-app-key',
      bugtrackUrl: 'https://my.bugtrack.io',
      moduleMetadata: { team: 'sdk' },
      sourcemaps: {
        filesToDeleteAfterUpload: ['baz/*.js'],
      },
      bundleSizeOptimizations: {
        excludeTracing: true,
      },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        org: 'my-org',
        authToken: 'my-token',
        applicationKey: 'my-app-key',
        // `bugtrackUrl` is resolved to the plugin's `url` option
        url: 'https://my.bugtrack.io',
        moduleMetadata: { team: 'sdk' },
        sourcemaps: {
          filesToDeleteAfterUpload: ['baz/*.js'],
          deleteSourcemapsAfterUpload: undefined,
          sdkDeleteSourceMaps: expect.any(Function),
        },
        bundleSizeOptimizations: {
          excludeTracing: true,
        },
      }),
    );
  });
});

describe('makeAddBugTrackVitePluginSolidStart2()', () => {
  it('passes the shared build-time options through to the vite plugin', () => {
    makeAddBugTrackVitePluginSolidStart2({
      org: 'my-org',
      project: 'my-project',
      authToken: 'my-token',
      bugtrackUrl: 'https://my-bugtrack.io',
      applicationKey: 'my-app',
      silent: true,
      bundleSizeOptimizations: { excludeTracing: true },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        org: 'my-org',
        project: 'my-project',
        authToken: 'my-token',
        // `bugtrackUrl` is spelled `url` on the plugin.
        url: 'https://my-bugtrack.io',
        applicationKey: 'my-app',
        silent: true,
        bundleSizeOptimizations: { excludeTracing: true },
      }),
    );
  });

  // `buildTimeInstrumentation` configures the orchestrion plugin, not the bundler plugin.
  it('does not forward `buildTimeInstrumentation` to the vite plugin', () => {
    makeAddBugTrackVitePluginSolidStart2({ org: 'my-org', buildTimeInstrumentation: false });

    expect(bugtrackVitePluginSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ buildTimeInstrumentation: expect.anything() }),
    );
  });

  it('always tags telemetry as solidstart', () => {
    makeAddBugTrackVitePluginSolidStart2({ org: 'my-org' });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        _metaOptions: { telemetry: { metaFramework: 'solidstart' } },
      }),
    );
  });

  it('warns when the removed `unstable_bugtrackVitePluginOptions` is still set', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    // @ts-expect-error - removed in v11, but JS configs get no type checking
    bugtrackSolidStart({ unstable_bugtrackVitePluginOptions: { org: 'other-org' } });

    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('unstable_bugtrackVitePluginOptions'));

    consoleWarnSpy.mockRestore();
  });
});

describe('release injection when the server adds the release to the page', () => {
  function applies(plugin: Plugin, config: UserConfig): boolean {
    return (plugin.apply as (config: UserConfig, env: unknown) => boolean)(config, { command: 'build' });
  }

  it('injects the release into the SolidStart 1 server builds only', () => {
    const [clientPlugin, serverPlugin] = makeAddBugTrackVitePlugin(
      { release: { name: 'my-release' } },
      { sdkEnabledSourceMaps: false },
      'my-release',
    );

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({ release: { name: 'my-release', inject: false } }),
    );
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ release: { name: 'my-release' } }));
    expect(applies(clientPlugin!, { router: { target: 'browser' } } as UserConfig)).toBe(true);
    expect(applies(clientPlugin!, { router: { target: 'server' } } as UserConfig)).toBe(false);
    expect(applies(serverPlugin!, { router: { target: 'server' } } as UserConfig)).toBe(true);
    expect(applies(serverPlugin!, { router: { target: 'browser' } } as UserConfig)).toBe(false);
  });

  describe('SolidStart 2', () => {
    type Environment = { name: string; config: { consumer: 'client' | 'server'; environments: object } };
    const environments = { client: {}, ssr: {}, nitro: {} };
    const client: Environment = { name: 'client', config: { consumer: 'client', environments } };
    const ssr: Environment = { name: 'ssr', config: { consumer: 'server', environments } };
    const nitro: Environment = { name: 'nitro', config: { consumer: 'server', environments } };

    /** The real plugins, after a plugin skipped `ssr` like the Nitro Vite plugin does for Nitro services. */
    async function createPlugins(): Promise<Plugin[]> {
      const { bugtrackVitePlugin } = (await vi.importActual('@bugtrack/bundler-plugins/vite')) as {
        bugtrackVitePlugin: (options: BugTrackVitePluginInternalOptions) => Plugin[];
      };
      bugtrackVitePluginSpy.mockImplementation(options => bugtrackVitePlugin({ ...options, telemetry: false }));

      const plugins = makeAddBugTrackVitePluginSolidStart2({}, { sdkEnabledSourceMaps: false }, 'my-release');
      for (const plugin of plugins) {
        (plugin.api as BugTrackVitePluginApi | undefined)?.skipEnvironment(environment => environment.name === 'ssr');
      }
      return plugins;
    }

    function appliedPlugins(plugins: Plugin[], environment: Environment): string[] {
      return plugins
        .filter(plugin => !plugin.applyToEnvironment || plugin.applyToEnvironment(environment as never))
        .map(plugin => plugin.name);
    }

    afterEach(() => {
      bugtrackVitePluginSpy.mockReset();
    });

    it('injects the release into the server environments only', async () => {
      const plugins = await createPlugins();

      expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.objectContaining({ release: { inject: false } }));
      expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(expect.not.objectContaining({ release: expect.anything() }));

      const [clientBugTrackPlugin, ...rest] = plugins;
      const serverBugTrackPlugin = rest.find(plugin => plugin.name === 'bugtrack-vite-plugin');
      expect(clientBugTrackPlugin!.applyToEnvironment!(client as never)).toBe(true);
      expect(clientBugTrackPlugin!.applyToEnvironment!(nitro as never)).toBe(false);
      expect(serverBugTrackPlugin!.applyToEnvironment!(client as never)).toBe(false);
      expect(serverBugTrackPlugin!.applyToEnvironment!(nitro as never)).toBe(true);
    });

    it('runs each BugTrack plugin once per environment, and keeps environments that another plugin skips', async () => {
      const plugins = await createPlugins();

      expect(appliedPlugins(plugins, client)).toEqual(['bugtrack-vite-plugin', 'bugtrack-vite-upload-staging']);
      expect(appliedPlugins(plugins, nitro)).toEqual([
        'bugtrack-vite-plugin',
        'bugtrack-vite-module-versions',
        'bugtrack-vite-upload-staging',
      ]);
      expect(appliedPlugins(plugins, ssr)).toEqual(['bugtrack-vite-module-versions']);
    });
  });

  it('keeps one plugin for all builds when the server adds no release', () => {
    const plugins = makeAddBugTrackVitePlugin({ release: { name: 'my-release', inject: false } });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledTimes(1);
    expect(plugins).toEqual([expect.objectContaining({ name: 'bugtrack-vite-debug-id-upload-plugin' })]);
    expect(plugins[0]).not.toHaveProperty('apply');
  });
});

describe.each([
  ['makeAddBugTrackVitePlugin', makeAddBugTrackVitePlugin],
  ['makeAddBugTrackVitePluginSolidStart2', makeAddBugTrackVitePluginSolidStart2],
] as const)('%s() source map deletion', (_name, makePlugin) => {
  it('asks for deletion once the SDK enabled the source maps', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: false };
    makePlugin({}, state);

    expect(getDeleteOption()).toBeUndefined();
    state.sdkEnabledSourceMaps = true;
    expect(getDeleteOption()).toBe(true);
  });

  it.each([true, false])('passes a user-set `deleteSourcemapsAfterUpload: %s` through', value => {
    makePlugin({ sourcemaps: { deleteSourcemapsAfterUpload: value } }, { sdkEnabledSourceMaps: !value });

    expect(getDeleteOption()).toBe(value);
  });

  it.each([[['./dist/**/*.map']], [[]]])(
    'lets a user-set `filesToDeleteAfterUpload: %j` replace the deletion',
    files => {
      makePlugin({ sourcemaps: { filesToDeleteAfterUpload: files } }, { sdkEnabledSourceMaps: true });

      expect(lastPluginOptions?.sourcemaps?.filesToDeleteAfterUpload).toEqual(files);
      expect(getDeleteOption()).toBeUndefined();
    },
  );

  it('lets a user-set `deleteSourcemapsAfterUpload: true` win over the user glob', () => {
    makePlugin(
      { sourcemaps: { deleteSourcemapsAfterUpload: true, filesToDeleteAfterUpload: ['./dist/**/*.map'] } },
      { sdkEnabledSourceMaps: true },
    );

    expect(getDeleteOption()).toBe(true);
  });

  // Nitro's environments only have their own `build.sourcemap` when the user sets Nitro's `sourcemap`.
  it.each([
    [undefined, true],
    ['nitro', undefined],
    ['ssr', undefined],
  ])('answers for the `%s` environment', (environment, deletion) => {
    makePlugin({}, { sdkEnabledSourceMaps: true });

    expect(getSdkDeleteOption(environment)).toBe(deletion);
  });

  it.each([undefined, 'nitro', 'ssr'])(
    'passes a user-set `deleteSourcemapsAfterUpload` to the `%s` environment',
    environment => {
      makePlugin({ sourcemaps: { deleteSourcemapsAfterUpload: true } }, { sdkEnabledSourceMaps: true });

      expect(getDeleteOption(environment)).toBe(true);
    },
  );

  // Makes the plugin remove all of the maps, also those a user's `assets` or `ignore` leave out.
  it('tells the bundler plugin whether the SDK enabled the source maps', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: false };
    makePlugin({ sourcemaps: { assets: ['./dist/client/**'] } }, state);

    expect(getSdkDeleteOption()).toBeUndefined();
    state.sdkEnabledSourceMaps = true;
    expect(getSdkDeleteOption()).toBe(true);
  });
});

describe.each([
  ['makeAddBugTrackVitePlugin', makeAddBugTrackVitePlugin],
  ['makeAddBugTrackVitePluginSolidStart2', makeAddBugTrackVitePluginSolidStart2],
] as const)('%s() with the new source map options', (_name, makePlugin) => {
  it('passes them through', () => {
    makePlugin({ sourcemaps: { upload: false, injectDebugIds: true, delete: false } });

    expect(lastPluginOptions?.sourcemaps).toEqual(
      expect.objectContaining({ upload: false, injectDebugIds: true, delete: false }),
    );
  });

  // The bundler plugin warns when both options are set, so it must only see what the user set.
  it.each([
    [{ delete: true }, undefined],
    [{ delete: false, deleteSourcemapsAfterUpload: true }, true],
  ] as const)('with %j it passes `deleteSourcemapsAfterUpload: %s`', (sourcemaps, expected) => {
    makePlugin({ sourcemaps }, { sdkEnabledSourceMaps: true });

    expect(lastPluginOptions?.sourcemaps?.deleteSourcemapsAfterUpload).toBe(expected);
  });

  it("deletes the maps the SDK enabled when `upload: true` replaces `disable: 'disable-upload'`", () => {
    makePlugin({ sourcemaps: { disable: 'disable-upload', upload: true } }, { sdkEnabledSourceMaps: true });

    expect(getDeleteOption()).toBe(true);
  });
});

it('makeAddBugTrackVitePlugin() asks for deletion when only the upload is disabled', () => {
  makeAddBugTrackVitePlugin({ sourcemaps: { disable: 'disable-upload' } }, { sdkEnabledSourceMaps: true });

  expect(getSdkDeleteOption()).toBe(true);
});

it('makeAddBugTrackVitePluginSolidStart2() keeps the source maps when only the upload is disabled', () => {
  makeAddBugTrackVitePluginSolidStart2({ sourcemaps: { disable: 'disable-upload' } }, { sdkEnabledSourceMaps: true });

  expect(getDeleteOption()).toBeUndefined();
});

// Vinxi passes its router to every SolidStart 1 `config` hook.
const vinxiClientConfig = { router: { target: 'client', name: 'client', root: '.' } } as UserConfig;

// The bundler plugin reads the option when its own `config` hook runs, which comes after ours.
describe.each([
  ['bugtrackSolidStart', () => bugtrackSolidStart()],
  ['bugtrackSolidStartVite', () => bugtrackSolidStartVite()],
] as const)('%s() in plugin order', (_name, getPlugins) => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('enables hidden source maps and asks the bundler plugin to delete them', () => {
    const config = runConfigHooks(getPlugins(), { ...vinxiClientConfig });

    expect(config.build?.sourcemap).toBe('hidden');
    expect(optionsAtBugTrackConfigHook).toEqual({ deletion: true, sdkDelete: true });
  });

  it('keeps source maps the user enabled', () => {
    const config = runConfigHooks(getPlugins(), { ...vinxiClientConfig, build: { sourcemap: 'hidden' } });

    expect(config.build?.sourcemap).toBe('hidden');
    expect(optionsAtBugTrackConfigHook).toEqual({ deletion: undefined, sdkDelete: undefined });
  });
});

describe('getUpdatedSourceMapSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  describe('when sourcemap is false', () => {
    it('should keep sourcemap as false and show short warning when debug is disabled', () => {
      const result = getUpdatedSourceMapSettings({ build: { sourcemap: false } });

      expect(result).toBe(false);
      // eslint-disable-next-line no-console
      expect(console.warn).toHaveBeenCalledWith(
        '[BugTrack] Source map generation is disabled in your SolidStart configuration.',
      );
    });

    it('should keep sourcemap as false and show long warning when debug is enabled', () => {
      const result = getUpdatedSourceMapSettings({ build: { sourcemap: false } }, { debug: true });

      expect(result).toBe(false);
      // eslint-disable-next-line no-console
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          '[BugTrack] Source map generation is currently disabled in your SolidStart configuration',
        ),
      );
      // eslint-disable-next-line no-console
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'This setting is either a default setting or was explicitly set in your configuration.',
        ),
      );
    });
  });

  describe('when sourcemap is explicitly set to valid values', () => {
    it.each([
      ['hidden', 'hidden'],
      ['inline', 'inline'],
      [true, true],
    ] as ('inline' | 'hidden' | boolean)[][])('should keep sourcemap as %s when set to %s', (input, expected) => {
      const result = getUpdatedSourceMapSettings({ build: { sourcemap: input } }, { debug: true });

      expect(result).toBe(expected);
      // eslint-disable-next-line no-console
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining(`[BugTrack] We discovered \`vite.build.sourcemap\` is set to \`${input.toString()}\``),
      );
    });
  });

  describe('when sourcemap is undefined or invalid', () => {
    it.each([[undefined], ['invalid'], ['something'], [null]])(
      'should set sourcemap to hidden when value is %s',
      input => {
        const result = getUpdatedSourceMapSettings({ build: { sourcemap: input as any } }, { debug: true });

        expect(result).toBe('hidden');
        // eslint-disable-next-line no-console
        expect(console.log).toHaveBeenCalledWith(
          expect.stringContaining(
            "[BugTrack] Enabled source map generation in the build options with `vite.build.sourcemap: 'hidden'`",
          ),
        );
      },
    );

    it.each([
      [{ upload: false }, undefined],
      [{ injectDebugIds: false }, undefined],
      [{ upload: true }, 'hidden'],
      [{ disable: true, upload: true }, 'hidden'],
      [{ disable: 'disable-upload' }, 'hidden'],
      [{ delete: true }, 'hidden'],
      [{ delete: false }, 'hidden'],
      [{ upload: false, delete: false }, 'hidden'],
      [{ upload: false, delete: true }, undefined],
      [{ injectDebugIds: false, delete: false }, undefined],
    ] as const)('with an unset setting and %j it returns %s', (sourcemaps, expected) => {
      expect(getUpdatedSourceMapSettings({}, { sourcemaps })).toBe(expected);
    });

    it.each([
      [{}, 'BugTrack removes the source maps from the build output.'],
      [{ delete: true }, 'BugTrack removes the source maps from the build output.'],
      [{ delete: false }, 'The source maps stay in the build output.'],
      [{ deleteSourcemapsAfterUpload: false }, 'The source maps stay in the build output.'],
      [{ disable: 'disable-upload' }, "`vite.build.sourcemap: 'hidden'`."],
    ] as const)('with %j it logs %s', (sourcemaps, message) => {
      getUpdatedSourceMapSettings({}, { debug: true, sourcemaps });

      // eslint-disable-next-line no-console
      expect(console.log).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`${escapeStringForRegex(message)}$`)));
    });

    it('should set sourcemap to hidden when build config is empty', () => {
      const result = getUpdatedSourceMapSettings({}, { debug: true });

      expect(result).toBe('hidden');
      // eslint-disable-next-line no-console
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining(
          "[BugTrack] Enabled source map generation in the build options with `vite.build.sourcemap: 'hidden'`",
        ),
      );
    });
  });
});
