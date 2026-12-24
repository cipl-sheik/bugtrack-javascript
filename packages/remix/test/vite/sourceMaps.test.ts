import type { BugTrackVitePluginInternalOptions } from '@bugtrack/bundler-plugins/vite';
import type { UserConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SourceMapState } from '../../src/vite/sourceMaps';
import {
  getUpdatedSourceMapSettings,
  makeAddBugTrackVitePlugin,
  makeEnableSourceMapsPlugin,
} from '../../src/vite/sourceMaps';

let capturedOptions: BugTrackVitePluginInternalOptions | undefined;

const bugtrackVitePluginSpy = vi.fn((options: BugTrackVitePluginInternalOptions) => {
  capturedOptions = options;
  return [{ name: 'bugtrack-vite-plugin' }];
});

vi.mock('@bugtrack/bundler-plugins/vite', () => ({
  bugtrackVitePlugin: (options: BugTrackVitePluginInternalOptions) => bugtrackVitePluginSpy(options),
}));

beforeEach(() => {
  vi.clearAllMocks();
  capturedOptions = undefined;
  delete process.env.BUGTRACK_ORG;
  delete process.env.BUGTRACK_PROJECT;
  delete process.env.BUGTRACK_AUTH_TOKEN;
});

function stubUploadCredentials(): void {
  vi.stubEnv('BUGTRACK_AUTH_TOKEN', 'token');
  vi.stubEnv('BUGTRACK_ORG', 'org');
  vi.stubEnv('BUGTRACK_PROJECT', 'project');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('makeEnableSourceMapsPlugin', () => {
  beforeEach(() => {
    stubUploadCredentials();
  });

  it('returns a build-time plugin that updates the source map setting', () => {
    const plugin = makeEnableSourceMapsPlugin({});

    expect(plugin.name).toBe('bugtrack-remix-update-source-map-setting');
    expect(plugin.apply).toBe('build');
    expect(plugin.enforce).toBe('post');
  });

  it('enables hidden source maps through its config hook and records it', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: false };
    const plugin = makeEnableSourceMapsPlugin({}, state);
    const config = plugin.config as (config: UserConfig) => UserConfig;

    expect(config({}).build?.sourcemap).toBe('hidden');
    expect(state.sdkEnabledSourceMaps).toBe(true);
  });

  it.each([['hidden'], [true], [false]] as const)('does not record a `%s` setting the user made', setting => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const state: SourceMapState = { sdkEnabledSourceMaps: true };
    const plugin = makeEnableSourceMapsPlugin({}, state);

    (plugin.config as (config: UserConfig) => UserConfig)({ build: { sourcemap: setting } });

    expect(state.sdkEnabledSourceMaps).toBe(false);
  });
});

describe('getUpdatedSourceMapSettings', () => {
  beforeEach(() => {
    stubUploadCredentials();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  it('keeps source maps disabled when the user turned them off', () => {
    expect(getUpdatedSourceMapSettings({ build: { sourcemap: false } })).toBe(false);
    // eslint-disable-next-line no-console
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Source map generation is disabled'));
  });

  it.each([['hidden'], ['inline'], [true]] as ('hidden' | 'inline' | boolean)[][])(
    'keeps the explicit `%s` setting',
    setting => {
      expect(getUpdatedSourceMapSettings({ build: { sourcemap: setting } })).toBe(setting);
    },
  );

  it.each([[undefined], ['invalid'], [null]])('enables hidden source maps when the setting is %s', setting => {
    expect(getUpdatedSourceMapSettings({ build: { sourcemap: setting as any } })).toBe('hidden');
  });

  it('enables hidden source maps when there is no build config', () => {
    expect(getUpdatedSourceMapSettings({})).toBe('hidden');
  });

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
    [{}, undefined],
    [{ disable: 'disable-upload' }, 'hidden'],
    [{ delete: false }, 'hidden'],
  ] as const)('without upload credentials, with an unset setting and %j it returns %s', (sourcemaps, expected) => {
    vi.stubEnv('BUGTRACK_AUTH_TOKEN', '');

    expect(getUpdatedSourceMapSettings({}, { sourcemaps })).toBe(expected);
  });

  it('leaves the Vite config alone when it turns no source maps on', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: true };
    const plugin = makeEnableSourceMapsPlugin({ sourcemaps: { upload: false } }, state);

    expect((plugin.config as (config: UserConfig) => UserConfig)({})).toEqual({});
    expect(state.sdkEnabledSourceMaps).toBe(false);
  });
});

describe('makeAddBugTrackVitePlugin', () => {
  it('forwards the user-specified options to the bundler plugin', () => {
    const errorHandler = vi.fn();

    makeAddBugTrackVitePlugin({
      org: 'my-org',
      project: 'my-project',
      authToken: 'my-token',
      bugtrackUrl: 'https://custom.bugtrack.io',
      headers: { 'X-Custom-Header': 'value' },
      silent: true,
      errorHandler,
      release: { name: 'my-release' },
      bundleSizeOptimizations: { excludeTracing: true },
    });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        org: 'my-org',
        project: 'my-project',
        authToken: 'my-token',
        url: 'https://custom.bugtrack.io',
        headers: { 'X-Custom-Header': 'value' },
        silent: true,
        errorHandler,
        release: { name: 'my-release' },
        bundleSizeOptimizations: { excludeTracing: true },
      }),
    );
  });

  it('falls back to the BugTrack environment variables', () => {
    process.env.BUGTRACK_ORG = 'env-org';
    process.env.BUGTRACK_PROJECT = 'env-project';
    process.env.BUGTRACK_AUTH_TOKEN = 'env-token';

    makeAddBugTrackVitePlugin({});

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({ org: 'env-org', project: 'env-project', authToken: 'env-token' }),
    );
  });

  it('reports remix as the metaFramework', () => {
    makeAddBugTrackVitePlugin({});

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({ _metaOptions: { telemetry: { metaFramework: 'remix' } } }),
    );
  });

  // Unlike React Router - which uploads from `bugtrackOnBuildEnd` and therefore has to keep the
  // bundler plugin's own upload switched off - this plugin *is* the uploader, so `disable` must
  // stay whatever the user chose.
  it('leaves the source map upload enabled', () => {
    makeAddBugTrackVitePlugin({});

    expect(capturedOptions?.sourcemaps?.disable).toBeUndefined();
  });

  function getDeleteOption(): boolean | undefined {
    const value = capturedOptions?.sourcemaps?.sdkDeleteSourceMaps;
    return typeof value === 'function' ? value() : value;
  }

  it('asks for deletion once the SDK enabled the source maps', () => {
    const state: SourceMapState = { sdkEnabledSourceMaps: false };
    makeAddBugTrackVitePlugin({}, state);

    expect(getDeleteOption()).toBeUndefined();
    state.sdkEnabledSourceMaps = true;
    expect(getDeleteOption()).toBe(true);
  });

  // With `disable: 'disable-upload'` the user uploads the maps by hand.
  it('keeps the source maps when only the upload is disabled', () => {
    makeAddBugTrackVitePlugin({ sourcemaps: { disable: 'disable-upload' } }, { sdkEnabledSourceMaps: true });

    expect(getDeleteOption()).toBeUndefined();
  });

  it('keeps the source maps with `upload: false`', () => {
    makeAddBugTrackVitePlugin({ sourcemaps: { upload: false } }, { sdkEnabledSourceMaps: true });

    expect(getDeleteOption()).toBeUndefined();
  });

  it('passes the new source map options through', () => {
    makeAddBugTrackVitePlugin({ sourcemaps: { upload: false, injectDebugIds: true, delete: false } });

    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({ upload: false, injectDebugIds: true, delete: false }),
      }),
    );
  });

  it.each([{ delete: true }, { delete: false, deleteSourcemapsAfterUpload: true }] as const)(
    'passes no `deleteSourcemapsAfterUpload` and no `sdkDeleteSourceMaps` with %j',
    sourcemaps => {
      makeAddBugTrackVitePlugin({ sourcemaps }, { sdkEnabledSourceMaps: true });

      expect(capturedOptions?.sourcemaps?.deleteSourcemapsAfterUpload).toBeUndefined();
      expect(capturedOptions?.sourcemaps?.sdkDeleteSourceMaps).toBeUndefined();
    },
  );

  it.each([
    [true, false, undefined],
    [false, true, true],
  ])(
    'ignores a user-set `deleteSourcemapsAfterUpload: %s` (SDK enabled the maps: %s)',
    (value, sdkEnabledSourceMaps, expected) => {
      makeAddBugTrackVitePlugin({ sourcemaps: { deleteSourcemapsAfterUpload: value } }, { sdkEnabledSourceMaps });

      expect(capturedOptions?.sourcemaps?.deleteSourcemapsAfterUpload).toBeUndefined();
      expect(getDeleteOption()).toBe(expected);
    },
  );

  it.each([[['./dist/**/*.map']], [[]]])(
    'lets a user-set `filesToDeleteAfterUpload: %j` replace the deletion',
    files => {
      makeAddBugTrackVitePlugin({ sourcemaps: { filesToDeleteAfterUpload: files } }, { sdkEnabledSourceMaps: true });

      expect(capturedOptions?.sourcemaps?.filesToDeleteAfterUpload).toEqual(files);
      expect(getDeleteOption()).toBeUndefined();
    },
  );
});
