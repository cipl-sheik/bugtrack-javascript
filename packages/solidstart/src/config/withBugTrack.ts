import { normalizeTunnelBasePath, debug, GLOBAL_OBJ, stringifyForCodeInjection } from '@bugtrack/core';
import { INSTRUMENTED_MODULE_NAMES } from '@bugtrack/server-utils/orchestrion/config';
import {
  commonJSInteropOptions,
  bugtrackCommonJSInteropPlugin,
  bugtrackOrchestrionPlugin,
} from '@bugtrack/server-utils/orchestrion/rollup';
import type { Nitro, NitroConfig } from 'nitropack';
import { RELEASE_GLOBAL } from '../common/release';
import { TUNNEL_BASE_PATH_GLOBAL } from '../common/tunnel';
import { getNitroRuntimeFilePath, getRuntimeRelease } from '../vite/release';
import { addBugTrackPluginToVite } from '../vite/bugtrackSolidStartVite';
import type { BugTrackSolidStartPluginOptions } from '../vite/types';
import {
  addDynamicImportEntryFileWrapper,
  addInstrumentationFileToBuild,
  addBugTrackTopImport,
} from './addInstrumentation';
import type { RollupConfig, SolidStartInlineConfig, SolidStartInlineServerConfig } from './types';

// ioredis requires this CommonJS helper to be bundled with it. Leaving it
// external makes Nitro resolve the default export as a namespace object.
const IORedisDependencies = ['standard-as-callback'];

const defaultBugTrackSolidStartPluginOptions: Omit<
  BugTrackSolidStartPluginOptions,
  'experimental_entrypointWrappedFunctions'
> &
  Required<Pick<BugTrackSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'>> = {
  experimental_entrypointWrappedFunctions: ['default', 'handler', 'server'],
};

/**
 * Modifies the passed in Solid Start configuration with build-time enhancements such as
 * building the `instrument.server.ts` file into the appropriate build folder based on
 * build preset.
 *
 * @param solidStartConfig A Solid Start configuration object, as usually passed to `defineConfig` in `app.config.ts|js`
 * @param bugtrackSolidStartPluginOptions Options to configure the plugin
 * @returns The modified config to be exported and passed back into `defineConfig`
 */
export function withBugTrack(
  solidStartConfig: SolidStartInlineConfig = {},
  bugtrackSolidStartPluginOptions: BugTrackSolidStartPluginOptions,
): SolidStartInlineConfig {
  const bugtrackPluginOptions = {
    ...bugtrackSolidStartPluginOptions,
    ...defaultBugTrackSolidStartPluginOptions,
  };

  const server = (solidStartConfig.server || {}) as SolidStartInlineServerConfig;
  // Requests reach the tunnel with `server.baseURL` still in front, so both sides serve it under that.
  const tunnelBasePath = normalizeTunnelBasePath(
    (server as SolidStartInlineServerConfig & { baseURL?: string }).baseURL,
  );
  // vinxi's dev server runs Nitro in this process, so the tunnel plugin can read it from here in dev.
  if (tunnelBasePath) {
    (GLOBAL_OBJ as { [TUNNEL_BASE_PATH_GLOBAL]?: string })[TUNNEL_BASE_PATH_GLOBAL] = tunnelBasePath;
  }

  const runtimeRelease = getRuntimeRelease(bugtrackPluginOptions);

  const viteConfig = solidStartConfig.vite;
  const vite =
    typeof viteConfig === 'function'
      ? (...args: Parameters<typeof viteConfig>) =>
          addBugTrackPluginToVite(viteConfig(...args), bugtrackPluginOptions, tunnelBasePath, runtimeRelease)
      : addBugTrackPluginToVite(viteConfig, bugtrackPluginOptions, tunnelBasePath, runtimeRelease);

  const addBuildTimeInstrumentation = bugtrackPluginOptions.buildTimeInstrumentation !== false;

  // Use a module so we don't override preset hooks.
  const bugtrackNitroModule = (nitro: Nitro) => {
    nitro.hooks.hook('rollup:before', async (nitro, rollupConfig) => {
      // Nitro types the `rollup:before` hook's `rollupConfig.plugins` as `string[]` (plugin paths),
      // but at runtime it holds resolved plugin objects we can push onto, so narrow to our own shape.
      const bugtrackRollupConfig = rollupConfig as unknown as RollupConfig;

      if (tunnelBasePath) {
        // The built server runs in another process, so the tunnel plugin reads the base path from the bundle.
        bugtrackRollupConfig.plugins.push({
          name: 'bugtrack-solidstart-tunnel-base-path',
          banner: `globalThis.${TUNNEL_BASE_PATH_GLOBAL} = ${stringifyForCodeInjection(tunnelBasePath)};`,
        });
      }

      if (runtimeRelease) {
        // Read by the release plugin, which adds the release to the pages for the browser SDK.
        bugtrackRollupConfig.plugins.push({
          name: 'bugtrack-solidstart-release',
          banner: `globalThis.${RELEASE_GLOBAL} = ${stringifyForCodeInjection(runtimeRelease)};`,
        });
      }

      if (addBuildTimeInstrumentation) {
        bugtrackRollupConfig.plugins.push(
          bugtrackOrchestrionPlugin({ buildTimeInstrumentation: bugtrackPluginOptions.buildTimeInstrumentation }),
          bugtrackCommonJSInteropPlugin(),
        );
      }

      if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === 'experimental_dynamic-import') {
        await addDynamicImportEntryFileWrapper({
          nitro,
          rollupConfig: bugtrackRollupConfig,
          bugtrackPluginOptions,
        });

        bugtrackSolidStartPluginOptions.debug &&
          debug.log(
            'Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.',
          );
      } else {
        await addInstrumentationFileToBuild(nitro);

        if (bugtrackSolidStartPluginOptions?.autoInjectServerBugTrack === 'top-level-import') {
          await addBugTrackTopImport(nitro);
        }
      }
    });
  };

  const existingModules = (server as SolidStartInlineServerConfig & { modules?: unknown[] }).modules || [];

  // An externalized dependency never passes through the orchestrion code transform, so force-inline
  // the instrumented modules. This has to be set statically on the Nitro config (not in a hook)
  // because externalization is a resolution-time decision made before Rollup normalizes `external`.
  let externals = (server as SolidStartInlineServerConfig & { externals?: { inline?: string[] } }).externals;
  let commonJS = (server as SolidStartInlineServerConfig & { commonJS?: NitroConfig['commonJS'] }).commonJS;
  if (addBuildTimeInstrumentation) {
    const existingInline = externals?.inline || [];
    externals = {
      ...externals,
      inline: [...new Set([...existingInline, ...INSTRUMENTED_MODULE_NAMES, ...IORedisDependencies])],
    };

    // The inlined drivers `require()` CommonJS dependencies that stay external. Fix the interop
    // for those requires (see `commonJSInteropOptions`). User-provided options win.
    commonJS = { ...commonJSInteropOptions(), ...commonJS };
  }

  return {
    ...solidStartConfig,
    vite,
    server: {
      ...server,
      externals,
      commonJS,
      modules: [...existingModules, bugtrackNitroModule],
      // Through `server.plugins`, since vinxi's dev server ignores plugins that Nitro modules add.
      plugins: [
        ...(server.plugins || []),
        getNitroRuntimeFilePath('tunnelPlugin.js'),
        ...(runtimeRelease ? [getNitroRuntimeFilePath('releasePlugin.js')] : []),
      ],
    },
  };
}
