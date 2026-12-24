import { warnOnIgnoredAutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import type { Plugin } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTransformPlugin } from '../../src/vite/autoInstrumentMiddleware';
import { bugtrackTanstackStart, type BugTrackTanstackStartOptions } from '../../src/vite/bugtrackTanstackStart';
import { makeServerInstrumentationPlugin } from '../../src/vite/serverInstrumentation';
import { makeAddBugTrackVitePlugin } from '../../src/vite/sourceMaps';
import { makeServerEntryTunnelPlugin, makeTunnelRoutePlugin } from '../../src/vite/tunnelRoute';

const mockBugTrackVitePlugin: Plugin = {
  name: 'bugtrack-vite-debug-id-upload-plugin',
  writeBundle: vi.fn(),
};

const mockEnableSourceMapsPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-react-source-maps',
  apply: 'build',
  enforce: 'post',
  config: vi.fn(),
};

const mockComposeNitroServiceSourceMapsPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-nitro-service-source-maps',
  apply: 'build',
  load: vi.fn(),
};

const mockEnableNitroSourceMapsPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-nitro-source-maps',
  apply: 'build',
};

const mockServerInstrumentationPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-server-instrumentation',
  apply: 'build',
};

const mockMiddlewarePlugin: Plugin = {
  name: 'bugtrack-vite-transform',
  apply: 'build',
  transform: vi.fn(),
};

const mockTunnelRoutePlugin: Plugin = {
  name: 'bugtrack-tanstackstart-tunnel-route',
  enforce: 'pre',
  transform: vi.fn(),
};

const mockServerEntryTunnelPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-server-entry-tunnel',
  enforce: 'pre',
  load: vi.fn(),
};

const mockTunnelBasePathPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-tunnel-base-path',
};

const mockRoutePatternPlugin: Plugin = {
  name: 'bugtrack-tanstackstart-route-patterns',
  enforce: 'pre',
  config: vi.fn(),
};

// Stub the orchestrion plugin so these stay pure wiring tests (no apm code transformer pulled in).
// Mirror the real plugin's contract: `buildTimeInstrumentation: false` yields the inert variant.
const orchestrionVite = vi.fn((options?: { buildTimeInstrumentation?: boolean }) => ({
  name: options?.buildTimeInstrumentation === false ? 'bugtrack-orchestrion-disabled' : 'bugtrack-orchestrion-vite',
}));
vi.mock('@bugtrack/server-utils/orchestrion/vite', () => ({
  bugtrackOrchestrionPlugin: (options?: { buildTimeInstrumentation?: boolean }) => orchestrionVite(options),
}));

const mockOrchestrionPlugin: Plugin = { name: 'bugtrack-orchestrion-vite' };

vi.mock('../../src/vite/routePatterns', () => ({
  makeRoutePatternPlugin: vi.fn(() => mockRoutePatternPlugin),
}));

vi.mock('../../src/vite/sourceMaps', () => ({
  createSourceMapState: vi.fn(() => ({ sdkEnabledSourceMaps: false, sdkEnabledNitroSourceMaps: false })),
  makeAddBugTrackVitePlugin: vi.fn(() => [mockBugTrackVitePlugin]),
  makeEnableSourceMapsVitePlugin: vi.fn(() => [mockEnableSourceMapsPlugin]),
}));

vi.mock('../../src/vite/nitroSourceMaps', () => ({
  makeComposeNitroServiceSourceMapsPlugin: vi.fn(() => mockComposeNitroServiceSourceMapsPlugin),
  makeEnableNitroSourceMapsPlugin: vi.fn(() => mockEnableNitroSourceMapsPlugin),
}));

vi.mock('../../src/vite/serverInstrumentation', () => ({
  makeServerInstrumentationPlugin: vi.fn(() => mockServerInstrumentationPlugin),
}));

vi.mock('@bugtrack/bundler-plugins/core', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  warnOnIgnoredAutoInstrumentOption: vi.fn(),
}));

vi.mock('../../src/vite/autoInstrumentMiddleware', () => ({
  makeTransformPlugin: vi.fn((options: BugTrackTanstackStartOptions) =>
    options.autoInstrument === false || options.autoInstrumentMiddleware === false ? undefined : mockMiddlewarePlugin,
  ),
}));

const getRuntimeRelease = vi.fn<(options: BugTrackTanstackStartOptions) => string | undefined>(() => undefined);
vi.mock('../../src/vite/release', () => ({
  getRuntimeRelease: (options: BugTrackTanstackStartOptions) => getRuntimeRelease(options),
}));

vi.mock('../../src/vite/tunnelRoute', () => ({
  makeTunnelRoutePlugin: vi.fn(() => mockTunnelRoutePlugin),
  makeServerEntryTunnelPlugin: vi.fn(() => mockServerEntryTunnelPlugin),
  makeTunnelBasePathPlugin: vi.fn(() => ({ plugin: mockTunnelBasePathPlugin, getBasePath: () => '' })),
}));

describe('bugtrackTanstackStart()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = 'production';
  });

  afterEach(() => {
    process.env.NODE_ENV = 'production';
  });

  describe('source maps', () => {
    it('returns source maps plugins in production mode', () => {
      const plugins = bugtrackTanstackStart({ autoInstrument: false });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockEnableSourceMapsPlugin,
        mockEnableNitroSourceMapsPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('returns no build-time plugins in development mode when tunnelRoute is not configured', () => {
      process.env.NODE_ENV = 'development';

      const plugins = bugtrackTanstackStart({ autoInstrument: false });

      expect(plugins).toEqual([mockRoutePatternPlugin, mockTunnelBasePathPlugin, mockServerEntryTunnelPlugin]);
    });

    it('returns only the tunnel route plugin in development mode when tunnelRoute is configured', () => {
      process.env.NODE_ENV = 'development';

      const plugins = bugtrackTanstackStart({
        autoInstrument: false,
        tunnelRoute: { allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'] },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockTunnelRoutePlugin,
      ]);
    });

    it('returns BugTrack Vite plugins but not enable source maps plugin when sourcemaps.disable is true', () => {
      const plugins = bugtrackTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('returns BugTrack Vite plugins but not enable source maps plugin when sourcemaps.disable is "disable-upload"', () => {
      const plugins = bugtrackTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: 'disable-upload' },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it.each([{ upload: false }, { injectDebugIds: false }, { injectDebugIds: false, delete: false }])(
      'returns no enable source maps plugin with sourcemaps %j',
      sourcemaps => {
        const plugins = bugtrackTanstackStart({ autoInstrument: false, sourcemaps });

        expect(plugins).not.toContain(mockEnableSourceMapsPlugin);
        expect(plugins).not.toContain(mockEnableNitroSourceMapsPlugin);
        expect(plugins).toContain(mockBugTrackVitePlugin);
      },
    );

    it.each([{ upload: false, delete: false }, { delete: true }, { disable: true, upload: true }])(
      'returns the enable source maps plugins with sourcemaps %j',
      sourcemaps => {
        const plugins = bugtrackTanstackStart({ autoInstrument: false, sourcemaps });

        expect(plugins).toContain(mockEnableSourceMapsPlugin);
        expect(plugins).toContain(mockEnableNitroSourceMapsPlugin);
      },
    );

    it('returns BugTrack Vite plugins and enable source maps plugin when sourcemaps.disable is false', () => {
      const plugins = bugtrackTanstackStart({
        autoInstrument: false,
        sourcemaps: { disable: false },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockEnableSourceMapsPlugin,
        mockEnableNitroSourceMapsPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });
  });

  describe('middleware auto-instrumentation', () => {
    it('includes middleware plugin by default', () => {
      const plugins = bugtrackTanstackStart({ sourcemaps: { disable: true } });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('includes middleware plugin when autoInstrumentMiddleware is true', () => {
      const plugins = bugtrackTanstackStart({
        autoInstrumentMiddleware: true,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('does not include middleware plugin when autoInstrumentMiddleware is false', () => {
      const plugins = bugtrackTanstackStart({
        autoInstrumentMiddleware: false,
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
      ]);
    });

    it('includes the transform plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      expect(bugtrackTanstackStart()).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('turns off the middleware plugin with `autoInstrument: false`', () => {
      expect(bugtrackTanstackStart({ autoInstrument: false })).not.toContain(mockMiddlewarePlugin);
    });

    it('warns that `autoInstrumentMiddleware` is ignored with `autoInstrument`', () => {
      bugtrackTanstackStart({ autoInstrument: { middleware: true }, autoInstrumentMiddleware: false });

      expect(warnOnIgnoredAutoInstrumentOption).toHaveBeenCalledWith(
        'autoInstrumentMiddleware',
        'autoInstrument.middleware',
      );
    });

    it.each([[{ autoInstrumentMiddleware: false }], [{ autoInstrument: { middleware: false } }]])(
      'does not warn with only one of the options: %j',
      options => {
        bugtrackTanstackStart(options);

        expect(warnOnIgnoredAutoInstrumentOption).not.toHaveBeenCalled();
      },
    );

    it('passes the options to makeTransformPlugin', () => {
      const options = { debug: true, reactComponentAnnotation: { enabled: true }, sourcemaps: { disable: true } };
      bugtrackTanstackStart(options);

      expect(makeTransformPlugin).toHaveBeenCalledWith(options);
    });
  });

  describe('release', () => {
    it('hands the release to the server entry and keeps the bundler plugin from injecting it', () => {
      getRuntimeRelease.mockReturnValueOnce('my-app@1.2.3');
      const options: BugTrackTanstackStartOptions = { release: { create: false }, sourcemaps: { disable: true } };

      bugtrackTanstackStart(options);

      expect(getRuntimeRelease).toHaveBeenCalledWith(options);
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), 'my-app@1.2.3');
      expect(makeServerInstrumentationPlugin).toHaveBeenCalledWith({ debug: undefined, release: 'my-app@1.2.3' });
      expect(makeAddBugTrackVitePlugin).toHaveBeenCalledWith(
        {
          release: { create: false, name: 'my-app@1.2.3', inject: false },
          sourcemaps: { disable: true },
        },
        expect.any(Object),
      );
    });

    it('passes the options to the bundler plugin as they are without a release to hand over', () => {
      const options: BugTrackTanstackStartOptions = { release: { name: 'my-app@1.2.3', inject: false } };

      bugtrackTanstackStart(options);

      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), undefined);
      expect(makeAddBugTrackVitePlugin).toHaveBeenCalledWith(options, expect.any(Object));
    });

    it('resolves no release in development mode', () => {
      process.env.NODE_ENV = 'development';

      bugtrackTanstackStart({ release: { name: 'my-app@1.2.3' } });

      expect(getRuntimeRelease).not.toHaveBeenCalled();
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(undefined, expect.any(Function), undefined);
    });
  });

  describe('managed tunnel route', () => {
    it('includes the managed tunnel route plugin in production when configured', () => {
      const plugins = bugtrackTanstackStart({
        tunnelRoute: {
          allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
          path: '/monitor',
        },
        sourcemaps: { disable: true },
      });

      expect(plugins).toEqual([
        mockRoutePatternPlugin,
        mockTunnelBasePathPlugin,
        mockServerEntryTunnelPlugin,
        mockTunnelRoutePlugin,
        mockServerInstrumentationPlugin,
        mockOrchestrionPlugin,
        mockBugTrackVitePlugin,
        mockComposeNitroServiceSourceMapsPlugin,
        mockMiddlewarePlugin,
      ]);
    });

    it('passes tunnelRoute options through to the tunnel route plugin', () => {
      const options: BugTrackTanstackStartOptions = {
        tunnelRoute: {
          allowedDsns: ['https://public@o0.ingest.bugtrack.io/0'],
          path: '/monitor' as const,
        },
        sourcemaps: { disable: true },
      };

      bugtrackTanstackStart(options);

      expect(makeTunnelRoutePlugin).toHaveBeenCalledWith(options.tunnelRoute, undefined);
      expect(makeServerEntryTunnelPlugin).toHaveBeenCalledWith(options.tunnelRoute, expect.any(Function), undefined);
    });

    it('warns once that `tunnelRoute` is deprecated', async () => {
      // The warning is shown once per process, so this needs a module that hasn't warned yet.
      vi.resetModules();
      const { bugtrackTanstackStart: freshBugTrackTanstackStart } = await import('../../src/vite/bugtrackTanstackStart');
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      freshBugTrackTanstackStart({ sourcemaps: { upload: false, injectDebugIds: false } });
      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('`tunnelRoute` option is deprecated'));

      freshBugTrackTanstackStart({ tunnelRoute: true, sourcemaps: { upload: false, injectDebugIds: false } });
      freshBugTrackTanstackStart({ tunnelRoute: '/monitor', sourcemaps: { upload: false, injectDebugIds: false } });

      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy).toHaveBeenCalledWith(
        '[@bugtrack/tanstackstart-react] The `tunnelRoute` option is deprecated. Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration()` to the server `BugTrack.init` instead.',
      );
      warnSpy.mockRestore();
    });
  });

  describe('server instrumentation', () => {
    it('passes debug through to the server instrumentation plugin', () => {
      bugtrackTanstackStart({ debug: true, sourcemaps: { disable: true } });

      expect(makeServerInstrumentationPlugin).toHaveBeenCalledWith({ debug: true });
    });

    it('does not add the server instrumentation plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      bugtrackTanstackStart({ sourcemaps: { disable: true } });

      expect(makeServerInstrumentationPlugin).not.toHaveBeenCalled();
    });
  });

  describe('orchestrion build-time instrumentation', () => {
    it('adds the orchestrion plugin by default', () => {
      const plugins = bugtrackTanstackStart({ sourcemaps: { disable: true } });

      expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: undefined });
      expect(plugins.map(plugin => plugin.name)).toContain('bugtrack-orchestrion-vite');
    });

    it('does not add the orchestrion plugin in development mode', () => {
      process.env.NODE_ENV = 'development';

      const plugins = bugtrackTanstackStart({ sourcemaps: { disable: true } });

      // Orchestrion force-bundles the instrumented (CommonJS) deps via `ssr.noExternal`, which the
      // `vite dev` SSR module runner can't evaluate — so it's a production-only transform.
      expect(orchestrionVite).not.toHaveBeenCalled();
      expect(plugins.map(plugin => plugin.name)).not.toContain('bugtrack-orchestrion-vite');
    });

    it('adds an inert orchestrion plugin when `buildTimeInstrumentation` is `false`', () => {
      const plugins = bugtrackTanstackStart({ buildTimeInstrumentation: false, sourcemaps: { disable: true } });
      const pluginNames = plugins.map(plugin => plugin.name);

      expect(orchestrionVite).toHaveBeenCalledWith({ buildTimeInstrumentation: false });
      expect(pluginNames).toContain('bugtrack-orchestrion-disabled');
      expect(pluginNames).not.toContain('bugtrack-orchestrion-vite');
    });
  });
});
