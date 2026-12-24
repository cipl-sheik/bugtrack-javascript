import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bugtrackEsbuildPlugin } from '../../src/bundler-plugin/esbuild';
import { bugtrackRollupPlugin } from '../../src/bundler-plugin/rollup';
import { bugtrackVitePlugin } from '../../src/bundler-plugin/vite';
import { bugtrackWebpackPlugin } from '../../src/bundler-plugin/webpack';

const orchestrionVite = vi.fn(() => ({ name: 'bugtrack-orchestrion-vite' }));
const orchestrionRollup = vi.fn(() => ({ name: 'bugtrack-orchestrion-rollup' }));
const orchestrionEsbuildSetup = vi.fn();
const orchestrionWebpackApply = vi.fn();
const bugtrackNitroVitePlugins = vi.fn((_options: unknown, _createBuildPluginManager: unknown) => [
  { name: 'bugtrack-nitro' },
]);

vi.mock('@bugtrack/bundler-plugins/vite', () => ({ bugtrackVitePlugin: () => [{ name: 'bugtrack-vite' }] }));
vi.mock('@bugtrack/bundler-plugins/rollup', () => ({ bugtrackRollupPlugin: () => [{ name: 'bugtrack-rollup' }] }));
vi.mock('@bugtrack/bundler-plugins/esbuild', () => ({
  bugtrackEsbuildPlugin: () => ({ name: 'bugtrack-esbuild', setup: vi.fn() }),
}));
vi.mock('@bugtrack/bundler-plugins/webpack', () => ({ bugtrackWebpackPlugin: () => ({ apply: vi.fn() }) }));

vi.mock('@bugtrack/server-utils/orchestrion/vite', () => ({ bugtrackOrchestrionPlugin: () => orchestrionVite() }));
vi.mock('@bugtrack/server-utils/nitro/vite', () => ({
  bugtrackNitroVitePlugins: (options: unknown, createBuildPluginManager: unknown) =>
    bugtrackNitroVitePlugins(options, createBuildPluginManager),
}));
vi.mock('@bugtrack/server-utils/orchestrion/rollup', () => ({ bugtrackOrchestrionPlugin: () => orchestrionRollup() }));
vi.mock('@bugtrack/server-utils/orchestrion/esbuild', () => ({
  bugtrackOrchestrionPlugin: () => ({ name: 'bugtrack-orchestrion-esbuild', setup: orchestrionEsbuildSetup }),
}));
vi.mock('@bugtrack/server-utils/orchestrion/webpack', () => ({
  bugtrackOrchestrionWebpackPlugin: () => ({ apply: orchestrionWebpackApply }),
}));

describe('@bugtrack/node bundler plugins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // The wrappers always wire in the orchestrion plugin. Opting out via
  // `buildTimeInstrumentation: false` is handled inside the orchestrion plugin
  // itself (covered in @bugtrack/server-utils), which returns an inert plugin.
  it('vite includes the orchestrion plugin', () => {
    const plugins = bugtrackVitePlugin();
    expect(plugins.map(p => p.name)).toContain('bugtrack-orchestrion-vite');
  });

  it('vite includes the Nitro plugins with the build options and the `nitro` options', () => {
    const plugins = bugtrackVitePlugin({
      org: 'my-org',
      url: 'https://bugtrack.example.com',
      nitro: { serverConfigFile: 'server/bugtrack.ts' },
    });

    expect(bugtrackNitroVitePlugins).toHaveBeenCalledWith(
      expect.objectContaining({
        org: 'my-org',
        bugtrackUrl: 'https://bugtrack.example.com',
        serverConfigFile: 'server/bugtrack.ts',
      }),
      expect.any(Function),
    );
    expect(plugins.map(p => p.name)).toContain('bugtrack-nitro');
  });

  it('vite gives the Nitro module no build plugin manager with `disable: true`, so it uploads no server source maps', () => {
    bugtrackVitePlugin({ disable: true });

    expect(bugtrackNitroVitePlugins).toHaveBeenCalledWith(expect.anything(), undefined);
  });

  it('rollup includes the orchestrion plugin', () => {
    const plugins = bugtrackRollupPlugin();
    expect(plugins.map(p => p.name)).toContain('bugtrack-orchestrion-rollup');
  });

  it('esbuild runs the orchestrion setup', async () => {
    await bugtrackEsbuildPlugin().setup({} as never);
    expect(orchestrionEsbuildSetup).toHaveBeenCalledTimes(1);
  });

  it('webpack applies the orchestrion plugin', () => {
    bugtrackWebpackPlugin().apply({} as never);
    expect(orchestrionWebpackApply).toHaveBeenCalledTimes(1);
  });
});
