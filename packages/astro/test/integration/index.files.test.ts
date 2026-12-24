import { afterEach, describe, expect, it, vi } from 'vitest';
import { bugtrackAstro } from '../../src/integration';

vi.mock('fs', async requireActual => {
  return {
    ...(await requireActual<any>()),
    existsSync: vi.fn(p => p.endsWith('js')),
  };
});

// Without a configured name, the real resolver falls back to the git revision of this checkout.
vi.mock('@bugtrack/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  resolveReleaseName: (name?: string) => name,
}));

const updateConfig = vi.fn();
const injectScript = vi.fn();
const config = {
  root: new URL('file://path/to/project'),
  outDir: new URL('file://path/to/project/out'),
};

describe('bugtrackAstro integration', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('injects client and server init scripts from default paths if they exist', () => {
    const integration = bugtrackAstro({});

    expect(integration.hooks['astro:config:setup']).toBeDefined();

    // @ts-expect-error - the hook exists and we only need to pass what we actually use
    integration.hooks['astro:config:setup']({ updateConfig, injectScript, config });

    expect(injectScript).toHaveBeenCalledTimes(2);
    expect(injectScript).toHaveBeenCalledWith('page', expect.stringMatching(/^import ".*\/bugtrack.client.config.js"/));
    const serverInitPlugin = updateConfig.mock.calls
      .flatMap(([viteConfig]) => viteConfig.vite?.plugins ?? [])
      .find(plugin => plugin?.name === 'bugtrack-astro-server-init');
    expect(serverInitPlugin.load(serverInitPlugin.resolveId('virtual:@bugtrack/astro/server-init'))).toMatch(
      /^import ".*\/bugtrack.server.config.js"/,
    );
  });

  it('imports the default server init file from the middleware entrypoint', async () => {
    const addMiddleware = vi.fn();
    const updateConfig = vi.fn();
    const setup = bugtrackAstro({}).hooks['astro:config:setup'] as (params: unknown) => Promise<void>;

    await setup({ updateConfig, injectScript, addMiddleware, config: { output: 'server' } });

    expect(addMiddleware).toHaveBeenCalledWith({
      order: 'pre',
      entrypoint: 'virtual:@bugtrack/astro/middleware',
    });

    const plugin = updateConfig.mock.calls
      .flatMap(([updatedConfig]) => updatedConfig.vite?.plugins ?? [])
      .find((vitePlugin: { name?: string }) => vitePlugin?.name === 'bugtrack-astro-server-init');
    expect(plugin.load('\0virtual:@bugtrack/astro/server-init')).toMatch(/^import ".*\/bugtrack.server.config.js";$/);
  });
});
