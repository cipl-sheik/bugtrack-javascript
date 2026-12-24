import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bugtrackNitroVitePlugins } from '../../src/nitro/vite';

const bugtrackNitroModule = { name: 'bugtrack', setup: vi.fn() };
const createBugTrackNitroModule = vi.fn((_options: unknown, _createOptions: unknown) => bugtrackNitroModule);

vi.mock('../../src/nitro/module', () => ({
  createBugTrackNitroModule: (options: unknown, createOptions: unknown) =>
    createBugTrackNitroModule(options, createOptions),
}));

describe('bugtrackNitroVitePlugins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('installs the BugTrack Nitro module, which handles the server source maps, through its `nitro` property', () => {
    const createBuildPluginManager = vi.fn();
    const nitroPlugin = bugtrackNitroVitePlugins({ serverConfigFile: 'server/bugtrack.ts' }, createBuildPluginManager).find(
      p => p.name === 'bugtrack-nitro',
    );

    expect(createBugTrackNitroModule).toHaveBeenCalledWith(
      { serverConfigFile: 'server/bugtrack.ts' },
      { installedBy: 'vite', createBuildPluginManager },
    );
    expect(nitroPlugin).toHaveProperty('nitro', bugtrackNitroModule);
  });

  it('keeps debug ID injection and upload of the BugTrack Vite plugin out of Nitro and its services', () => {
    const skipEnvironment = vi.fn();
    const plugin = bugtrackNitroVitePlugins({}, vi.fn()).find(
      p => p.name === 'bugtrack-nitro-skip-environments',
    ) as unknown as {
      configResolved: (config: unknown) => void;
    };

    plugin.configResolved({
      plugins: [
        { name: 'other-plugin', api: { skipEnvironment: vi.fn() } },
        { name: 'bugtrack-vite-plugin', api: { skipEnvironment } },
      ],
    });

    expect(skipEnvironment).toHaveBeenCalledTimes(1);
    const isSkipped = skipEnvironment.mock.calls[0]![0] as (environment: unknown) => boolean;
    const environments = { client: {}, ssr: {}, worker: {}, nitro: {} };
    const environment = (name: string, outDir: string, names: object = environments) => ({
      name,
      config: { consumer: name === 'client' ? 'client' : 'server', environments: names, build: { outDir } },
    });
    expect(isSkipped(environment('nitro', '/app/.output/server'))).toBe(true);
    expect(isSkipped(environment('ssr', '/app/node_modules/.nitro/vite/services/ssr'))).toBe(true);
    expect(isSkipped(environment('ssr', 'C:\\app\\node_modules\\.nitro\\vite\\services\\ssr'))).toBe(true);
    expect(isSkipped(environment('client', '/app/.output/public'))).toBe(false);
    // A server environment that Nitro does not bundle again, such as one with its own output.
    expect(isSkipped(environment('worker', '/app/dist/worker'))).toBe(false);
    expect(isSkipped(environment('ssr', '/app/vite/services/ssr', { client: {}, ssr: {} }))).toBe(false);
  });

  it('leaves the BugTrack Vite plugin alone with `sourcemaps.disable: true`', () => {
    const names = bugtrackNitroVitePlugins({ sourcemaps: { disable: true } }, vi.fn()).map(p => p.name);

    expect(names).toEqual(['bugtrack-nitro']);
  });
});
