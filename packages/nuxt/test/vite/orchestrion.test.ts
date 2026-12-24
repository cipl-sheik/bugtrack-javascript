import type { Nuxt } from '@nuxt/schema';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mockBugTrackOrchestrionPlugin = vi.fn(() => ({ name: 'bugtrack-orchestrion-plugin' }));
const mockCommonJSInteropOptions = {
  requireReturnsDefault: vi.fn(),
  ignoreTryCatch: vi.fn(),
};

function createMockNuxt(options: { _prepare?: boolean; dev?: boolean } = {}) {
  const hooks: Record<string, Array<(...args: any[]) => void | Promise<void>>> = {};

  return {
    options: { _prepare: options._prepare ?? false, dev: options.dev ?? false },
    hook: (name: string, callback: (...args: any[]) => void | Promise<void>) => {
      hooks[name] = hooks[name] || [];
      hooks[name].push(callback);
    },
    triggerHook: async (name: string, ...args: any[]) => {
      for (const callback of hooks[name] || []) {
        await callback(...args);
      }
    },
  };
}

describe('setupOrchestrion', () => {
  beforeAll(async () => {
    vi.doMock('@bugtrack/server-utils/orchestrion/config', () => ({
      INSTRUMENTED_MODULE_NAMES: ['mysql', 'ioredis'],
    }));
    vi.doMock('@bugtrack/server-utils/orchestrion/rollup', () => ({
      bugtrackOrchestrionPlugin: mockBugTrackOrchestrionPlugin,
      bugtrackCommonJSInteropPlugin: () => ({ name: 'bugtrack-commonjs-interop' }),
      commonJSInteropOptions: () => mockCommonJSInteropOptions,
    }));
    // The module reaches `@bugtrack/core` and `@nuxt/kit` through `./utils`. Transforming those
    // charged the first test, which timed out on slower CI runners. The tests never reset the
    // module registry, so this one evaluation is the one they all reuse.
    await import('../../src/vite/orchestrion');
  }, 60_000);

  afterAll(() => {
    vi.doUnmock('@bugtrack/server-utils/orchestrion/config');
    vi.doUnmock('@bugtrack/server-utils/orchestrion/rollup');
  });

  beforeEach(() => {
    mockBugTrackOrchestrionPlugin.mockClear();
  });

  it('adds the transformer and preserves existing inline dependencies', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const existingPlugin = { name: 'existing-plugin' };
    const nitroConfig = {
      rollupConfig: { plugins: existingPlugin },
      externals: { inline: ['ioredis', 'custom-dependency'] },
    };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).toHaveBeenCalledOnce();
    expect(nitroConfig.rollupConfig.plugins).toEqual([
      existingPlugin,
      { name: 'bugtrack-orchestrion-plugin' },
      { name: 'bugtrack-commonjs-interop' },
    ]);
    expect(nitroConfig.externals.inline).toEqual(['ioredis', 'custom-dependency', 'mysql', 'standard-as-callback']);
  });

  it('adds the plugin with the workerd channel facade on a Cloudflare preset even without a server config file', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = { preset: 'cloudflare_module' };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', false);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).toHaveBeenCalledWith({
      dcModule: '@bugtrack/cloudflare/orchestrion-diagnostics-channel',
    });
  });

  it('adds the plugin on a non-Cloudflare preset when a server config exists', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = { preset: 'node-server' };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).toHaveBeenCalledWith({});
  });

  it('does not run without a server config file on a non-Cloudflare preset', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = { preset: 'node-server' };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', false);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).not.toHaveBeenCalled();
    expect(nitroConfig).toEqual({ preset: 'node-server' });
  });

  it('initializes absent Nitro configuration', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = {};

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(nitroConfig).toEqual({
      rollupConfig: { plugins: [{ name: 'bugtrack-orchestrion-plugin' }, { name: 'bugtrack-commonjs-interop' }] },
      externals: { inline: ['mysql', 'ioredis', 'standard-as-callback'] },
      commonJS: mockCommonJSInteropOptions,
    });
  });

  it('does not set `externals` on Nitro v3', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = {};

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro3', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(nitroConfig).toEqual({
      rollupConfig: { plugins: [{ name: 'bugtrack-orchestrion-plugin' }, { name: 'bugtrack-commonjs-interop' }] },
      commonJS: mockCommonJSInteropOptions,
    });
  });

  it('preserves user-provided CommonJS options', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const userRequireReturnsDefault = vi.fn();
    const nitroConfig = { commonJS: { requireReturnsDefault: userRequireReturnsDefault } };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(nitroConfig.commonJS).toEqual({
      requireReturnsDefault: userRequireReturnsDefault,
      ignoreTryCatch: mockCommonJSInteropOptions.ignoreTryCatch,
    });
  });

  it('does not change Nitro configuration when `buildTimeInstrumentation` is `false`', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt();
    const nitroConfig = {};

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true, false);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).not.toHaveBeenCalled();
    expect(nitroConfig).toEqual({});
  });

  it('does not change Nitro configuration in dev mode', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt({ dev: true });
    const nitroConfig = {};

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    // Nothing to transform in dev, and inlining the CommonJS drivers there breaks them.
    expect(mockBugTrackOrchestrionPlugin).not.toHaveBeenCalled();
    expect(nitroConfig).toEqual({});
  });

  it('does not change Nitro configuration in prepare mode', async () => {
    const { setupOrchestrion } = await import('../../src/vite/orchestrion');
    const mockNuxt = createMockNuxt({ _prepare: true });
    const nitroConfig = { rollupConfig: { plugins: [] } };

    setupOrchestrion(mockNuxt as unknown as Nuxt, 'nitro2', true);
    await mockNuxt.triggerHook('nitro:config', nitroConfig);

    expect(mockBugTrackOrchestrionPlugin).not.toHaveBeenCalled();
    expect(nitroConfig).toEqual({ rollupConfig: { plugins: [] } });
  });
});
