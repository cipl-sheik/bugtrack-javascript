import { bugtrackVitePlugin } from '@bugtrack/bundler-plugins/vite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCustomBugTrackVitePlugins } from '../../src/vite/makeCustomBugTrackVitePlugins';

vi.mock('@bugtrack/bundler-plugins/vite', () => ({
  bugtrackVitePlugin: vi.fn().mockReturnValue([{ name: 'bugtrack-vite-plugin' }]),
}));

describe('makeCustomBugTrackVitePlugins', () => {
  beforeEach(() => {
    // Without this, `toHaveBeenCalledWith` can match a call made by an earlier test,
    // so assertions pass against stale arguments instead of their own.
    vi.clearAllMocks();
  });

  // The release reaches the server build and the browser through `makeClientReleasePlugin`, so it stays out of the
  // content-hashed chunks.
  it('should pass release configuration to bugtrackVitePlugin with injection turned off', async () => {
    await makeCustomBugTrackVitePlugins({ release: { name: 'test-release', inject: true } });

    expect(bugtrackVitePlugin).toHaveBeenCalledTimes(1);
    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        release: {
          name: 'test-release',
          inject: false,
        },
      }),
    );
  });

  it('should pass applicationKey to bugtrackVitePlugin', async () => {
    await makeCustomBugTrackVitePlugins({
      applicationKey: 'my-app-key',
    });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationKey: 'my-app-key',
      }),
    );
  });

  it('should return all plugins from bugtrackVitePlugin', async () => {
    const plugins = await makeCustomBugTrackVitePlugins({});
    expect(plugins).toHaveLength(1);
    expect(plugins?.[0]?.name).toBe('bugtrack-vite-plugin');
  });

  // React Router hashes the client files for Subresource Integrity before `bugtrackOnBuildEnd` runs,
  // so the plugin injects the debug IDs during the build.
  it('should inject debug IDs without uploading by default', async () => {
    await makeCustomBugTrackVitePlugins({});

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: expect.objectContaining({
          upload: false,
          injectDebugIds: true,
        }),
      }),
    );
  });

  it.each([[{ injectDebugIds: false }], [{ disable: true }]])(
    'should not inject debug IDs when the user turns injection off (%j)',
    async sourcemaps => {
      await makeCustomBugTrackVitePlugins({ sourcemaps });

      expect(bugtrackVitePlugin).toHaveBeenCalledWith(
        expect.objectContaining({
          sourcemaps: expect.objectContaining({ injectDebugIds: false }),
        }),
      );
    },
  );

  // `makeEnableSourceMapsPlugin` turns the maps on and `bugtrackOnBuildEnd` uploads and deletes them.
  // The plugin must not turn maps on that the SDK left off, nor delete them before the upload.
  // No user option may change this.
  it('should never upload or manage the source maps in the plugin whatever the user configures', async () => {
    await makeCustomBugTrackVitePlugins({
      sourcemaps: {
        disable: false,
        upload: true,
        injectDebugIds: true,
        delete: true,
        assets: ['dist/**'],
        filesToDeleteAfterUpload: ['./build/**/*.map'],
      },
    });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        sourcemaps: {
          upload: false,
          injectDebugIds: true,
          sdkDeleteSourceMaps: false,
          filesToDeleteAfterUpload: undefined,
        },
      }),
    );
  });

  // metaFramework identifies the SDK to BugTrack telemetry, so it stays pinned.
  it('should always report react-router as the metaFramework', async () => {
    await makeCustomBugTrackVitePlugins({ org: 'my-org' });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        _metaOptions: {
          telemetry: {
            metaFramework: 'react-router',
          },
        },
      }),
    );
  });

  it('should pass reactComponentAnnotation through to bugtrackVitePlugin', async () => {
    await makeCustomBugTrackVitePlugins({
      reactComponentAnnotation: { enabled: true, ignoredComponents: ['MyComponent'] },
    });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        reactComponentAnnotation: { enabled: true, ignoredComponents: ['MyComponent'] },
      }),
    );
  });

  it('should pass moduleMetadata through to bugtrackVitePlugin', async () => {
    await makeCustomBugTrackVitePlugins({ moduleMetadata: { team: 'sdk' } });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(expect.objectContaining({ moduleMetadata: { team: 'sdk' } }));
  });

  // Release creation runs in the plugin's `writeBundle`, so these have to reach the plugin too.
  it('should pass self-hosted and logging options through to bugtrackVitePlugin', async () => {
    const errorHandler = (): void => undefined;

    await makeCustomBugTrackVitePlugins({
      bugtrackUrl: 'https://my.bugtrack.io',
      headers: { 'X-My-Header': 'foo' },
      silent: true,
      errorHandler,
    });

    expect(bugtrackVitePlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        // `bugtrackUrl` is spelled `url` on the plugin
        url: 'https://my.bugtrack.io',
        headers: { 'X-My-Header': 'foo' },
        silent: true,
        errorHandler,
      }),
    );
  });

  it('should warn when the removed `unstable_bugtrackVitePluginOptions` is still set', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    // @ts-expect-error - removed in v11, but JS configs get no type checking
    await makeCustomBugTrackVitePlugins({ unstable_bugtrackVitePluginOptions: { org: 'other-org' } });

    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('unstable_bugtrackVitePluginOptions'));

    consoleWarnSpy.mockRestore();
  });

  // The Vite plugin gets none of the user's source map options, so it cannot warn itself.
  it('warns about conflicting source map options', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await makeCustomBugTrackVitePlugins({ sourcemaps: { delete: false, filesToDeleteAfterUpload: ['build/**/*.map'] } });

    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('`sourcemaps.filesToDeleteAfterUpload` still deletes the files'),
    );

    consoleWarnSpy.mockRestore();
  });
});
