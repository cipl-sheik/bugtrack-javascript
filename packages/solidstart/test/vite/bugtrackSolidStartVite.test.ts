import type { Plugin } from 'vite';
import * as bundlerPluginsVite from '@bugtrack/bundler-plugins/vite';
import { describe, expect, it, vi } from 'vitest';
import { bugtrackSolidStartVite } from '../../src/vite/bugtrackSolidStartVite';

vi.spyOn(console, 'log').mockImplementation(() => {
  /* noop */
});
vi.spyOn(console, 'warn').mockImplementation(() => {
  /* noop */
});

function getBugTrackSolidStartVitePlugins(options?: Parameters<typeof bugtrackSolidStartVite>[0]): Plugin[] {
  return bugtrackSolidStartVite({
    project: 'project',
    org: 'org',
    authToken: 'token',
    ...options,
  });
}

describe('bugtrackSolidStartVite()', () => {
  it('returns an array of vite plugins', () => {
    const plugins = getBugTrackSolidStartVitePlugins();
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual([
      'bugtrack-solidstart-tunnel-base-path',
      'bugtrack-solidstart-build-instrumentation-file',
      'bugtrack-solidstart-update-source-map-setting',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
    ]);
  });

  it("only adds the bundler plugin for module versions if source maps upload isn't enabled", () => {
    const bugtrackVitePluginSpy = vi.spyOn(bundlerPluginsVite, 'bugtrackVitePlugin');
    bugtrackVitePluginSpy.mockClear();

    const plugins = getBugTrackSolidStartVitePlugins({ sourcemaps: { disable: true }, debug: true });
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual([
      'bugtrack-solidstart-tunnel-base-path',
      'bugtrack-solidstart-build-instrumentation-file',
      'bugtrack-vite-plugin',
      'bugtrack-vite-module-versions',
      'bugtrack-vite-upload-staging',
    ]);
    expect(bugtrackVitePluginSpy).toHaveBeenCalledWith({
      debug: true,
      telemetry: false,
      sourcemaps: { upload: false, injectDebugIds: false },
      release: { inject: false, create: false, finalize: false, setCommits: false, deploy: false },
    });
  });

  it('returns only build-instrumentation-file plugin if `NODE_ENV` is development', async () => {
    const previousEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const plugins = getBugTrackSolidStartVitePlugins({ sourcemaps: { disable: false } });
    const names = plugins.map(plugin => plugin.name);
    expect(names).toEqual(['bugtrack-solidstart-tunnel-base-path', 'bugtrack-solidstart-build-instrumentation-file']);

    process.env.NODE_ENV = previousEnv;
  });
});
