import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClientRelease, makeClientReleasePlugin } from '../../src/vite/makeClientReleasePlugin';
import { makeConfigInjectorPlugin } from '../../src/vite/makeConfigInjectorPlugin';
import { makeCustomBugTrackVitePlugins } from '../../src/vite/makeCustomBugTrackVitePlugins';
import { makeEnableSourceMapsPlugin } from '../../src/vite/makeEnableSourceMapsPlugin';
import { makeServerBuildCapturePlugin } from '../../src/vite/makeServerBuildCapturePlugin';
import { makeTunnelBasePathPlugin } from '../../src/vite/makeTunnelBasePathPlugin';
import { bugtrackReactRouter } from '../../src/vite/plugin';

vi.spyOn(console, 'log').mockImplementation(() => {
  /* noop */
});
vi.spyOn(console, 'warn').mockImplementation(() => {
  /* noop */
});

vi.mock('../../src/vite/makeClientReleasePlugin');
vi.mock('../../src/vite/makeCustomBugTrackVitePlugins');
vi.mock('../../src/vite/makeEnableSourceMapsPlugin');
vi.mock('../../src/vite/makeConfigInjectorPlugin');
vi.mock('../../src/vite/makeServerBuildCapturePlugin');
vi.mock('../../src/vite/makeTunnelBasePathPlugin');

// Stub the orchestrion plugin so these stay pure wiring tests (no apm code transformer pulled in).
// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionVite = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'bugtrack-orchestrion-disabled' : 'bugtrack-orchestrion-vite',
}));
vi.mock('@bugtrack/server-utils/orchestrion/vite', () => ({
  bugtrackOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionVite(options),
}));

describe('bugtrackReactRouter', () => {
  const mockPlugins = [{ name: 'test-plugin' }];
  const mockSourceMapsPlugin = { name: 'source-maps-plugin' };
  const mockConfigInjectorPlugin = { name: 'bugtrack-config-injector' };
  const mockServerBuildCapturePlugin = { name: 'bugtrack-react-router-server-build-capture' };
  const mockTunnelBasePathPlugin = { name: 'bugtrack-react-router-tunnel-base-path' };
  const mockOrchestrionPlugin = { name: 'bugtrack-orchestrion-vite' };
  const mockClientReleasePlugin = { name: 'bugtrack-react-router-client-release' };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(makeCustomBugTrackVitePlugins).mockResolvedValue(mockPlugins);
    vi.mocked(makeEnableSourceMapsPlugin).mockReturnValue(mockSourceMapsPlugin);
    vi.mocked(makeConfigInjectorPlugin).mockReturnValue(mockConfigInjectorPlugin);
    vi.mocked(makeServerBuildCapturePlugin).mockReturnValue(mockServerBuildCapturePlugin);
    vi.mocked(makeTunnelBasePathPlugin).mockReturnValue(mockTunnelBasePathPlugin);
    vi.mocked(getClientRelease).mockReturnValue(undefined);
    vi.mocked(makeClientReleasePlugin).mockReturnValue(mockClientReleasePlugin);
  });

  afterEach(() => {
    vi.resetModules();
  });

  it('should return bugtrack config injector plugin in development mode', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const result = await bugtrackReactRouter({}, { command: 'build', mode: 'production' });

    expect(result).toEqual([mockConfigInjectorPlugin, mockServerBuildCapturePlugin, mockTunnelBasePathPlugin]);
    expect(makeCustomBugTrackVitePlugins).not.toHaveBeenCalled();
    expect(makeEnableSourceMapsPlugin).not.toHaveBeenCalled();

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('should return config injector plugin when not in build mode', async () => {
    const result = await bugtrackReactRouter({}, { command: 'serve', mode: 'production' });

    expect(result).toEqual([mockConfigInjectorPlugin, mockServerBuildCapturePlugin, mockTunnelBasePathPlugin]);
    expect(makeCustomBugTrackVitePlugins).not.toHaveBeenCalled();
    expect(makeEnableSourceMapsPlugin).not.toHaveBeenCalled();
  });

  it('should return config injector plugin in development build mode', async () => {
    const result = await bugtrackReactRouter({}, { command: 'build', mode: 'development' });

    expect(result).toEqual([mockConfigInjectorPlugin, mockServerBuildCapturePlugin, mockTunnelBasePathPlugin]);
    expect(makeCustomBugTrackVitePlugins).not.toHaveBeenCalled();
    expect(makeEnableSourceMapsPlugin).not.toHaveBeenCalled();
  });

  it('should return all plugins in production build mode', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const result = await bugtrackReactRouter({}, { command: 'build', mode: 'production' });

    expect(result).toEqual([
      mockConfigInjectorPlugin,
      mockServerBuildCapturePlugin,
      mockTunnelBasePathPlugin,
      mockOrchestrionPlugin,
      mockSourceMapsPlugin,
      ...mockPlugins,
    ]);
    expect(makeConfigInjectorPlugin).toHaveBeenCalledWith({});
    expect(makeServerBuildCapturePlugin).toHaveBeenCalled();
    expect(makeCustomBugTrackVitePlugins).toHaveBeenCalledWith({});
    expect(makeEnableSourceMapsPlugin).toHaveBeenCalledWith({});

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('passes the release to the browser at runtime when there is one', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    vi.mocked(getClientRelease).mockReturnValue('v1.0.0');

    const result = await bugtrackReactRouter({}, { command: 'build', mode: 'production' });

    expect(makeClientReleasePlugin).toHaveBeenCalledWith('v1.0.0');
    expect(result).toContain(mockClientReleasePlugin);
    expect(makeCustomBugTrackVitePlugins).toHaveBeenCalledWith({});

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('resolves the release after building the BugTrack plugins, which load `.env.bugtrack-build-plugin`', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    await bugtrackReactRouter({}, { command: 'build', mode: 'production' });

    expect(vi.mocked(makeCustomBugTrackVitePlugins).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(getClientRelease).mock.invocationCallOrder[0]!,
    );

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('should pass release configuration to plugins', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const options = {
      release: {
        name: 'v1.0.0',
      },
    };

    await bugtrackReactRouter(options, { command: 'build', mode: 'production' });

    expect(makeConfigInjectorPlugin).toHaveBeenCalledWith(options);
    expect(makeCustomBugTrackVitePlugins).toHaveBeenCalledWith(options);
    expect(makeEnableSourceMapsPlugin).toHaveBeenCalledWith(options);

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('adds the orchestrion plugin to the server build by default', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const result = await bugtrackReactRouter({}, { command: 'build', mode: 'production' });
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
    expect(result.map(plugin => plugin?.name)).toContain('bugtrack-orchestrion-vite');

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('adds an inert orchestrion plugin when `buildTimeInstrumentation` is `false`', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const result = await bugtrackReactRouter(
      { buildTimeInstrumentation: false },
      { command: 'build', mode: 'production' },
    );
    const pluginNames = result.map(plugin => plugin?.name);
    expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: false });
    expect(pluginNames).toContain('bugtrack-orchestrion-disabled');
    expect(pluginNames).not.toContain('bugtrack-orchestrion-vite');

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('does not add the orchestrion plugin to the dev server (serve command)', async () => {
    const result = await bugtrackReactRouter({}, { command: 'serve', mode: 'production' });
    expect(orchestrionVite).not.toHaveBeenCalled();
    const pluginNames = result.map(plugin => plugin?.name);
    expect(pluginNames).not.toContain('bugtrack-orchestrion-vite');
    expect(pluginNames).not.toContain('bugtrack-orchestrion-disabled');
  });
});
