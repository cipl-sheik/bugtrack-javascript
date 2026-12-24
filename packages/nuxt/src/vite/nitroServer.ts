import { addNitroPlugin, createResolver } from '@nuxt/kit';
import type { Nuxt } from '@nuxt/schema';
import { consoleSandbox } from '@bugtrack/core';
import type { Nitro } from 'nitropack/types';
import type { BugTrackNuxtModuleOptions } from '../common/types';
import {
  addDynamicImportEntryFileWrapper,
  addBugTrackTopImport,
  addServerConfigPlugin,
  addServerConfigShimWithWarning,
  addServerConfigToBuild,
} from './addServerConfig';
import { addDatabaseInstrumentation } from './databaseConfig';
import { addMiddlewareImports, addMiddlewareInstrumentation } from './middlewareConfig';
import { addCacheStorageInstrumentation, addStorageInstrumentation } from './storageConfig';
import { addRuntimeInjectionTraceDep, type ServerApi } from './utils';

type NitroModuleOptions = Omit<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'> &
  Required<Pick<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'>>;

/**
 * Sets up the server SDK on the Nitro side: the server config plugin, the server plugins, and the
 * middleware, storage and database instrumentation.
 *
 * Without a `serverConfigFile` (on Cloudflare, `withBugTrack` initializes the SDK), it sets up everything except the
 * server config.
 */
export function setupNitroServer(
  nuxt: Nuxt,
  serverApi: Exclude<ServerApi, 'nuxt'>,
  serverConfigFile: string | undefined,
  moduleOptions: NitroModuleOptions,
  hasCloudflareOptionsFile: boolean,
): void {
  const isNitroV3 = serverApi === 'nitro3';
  const moduleDirResolver = createResolver(import.meta.url);
  // oxlint-disable-next-line typescript/no-deprecated -- supported until removal
  const injectMode = moduleOptions.autoInjectServerBugTrack;
  // The deprecated inject modes replace the default in-bundle initialization until their removal
  const deprecatedInjectMode =
    injectMode === 'top-level-import' || injectMode === 'experimental_dynamic-import' ? injectMode : undefined;

  if (serverConfigFile && !deprecatedInjectMode) {
    addServerConfigPlugin(
      nuxt,
      serverConfigFile,
      !isNitroV3,
      hasCloudflareOptionsFile,
      moduleOptions._experimental?.vercelCronsMonitoring,
    );
  }

  if (isNitroV3) {
    addNitroPlugin(moduleDirResolver.resolve('./runtime/plugins/handler.server'));
    addNitroPlugin(moduleDirResolver.resolve('./runtime/plugins/update-route-name.server'));
  } else {
    addNitroPlugin(moduleDirResolver.resolve('./runtime/plugins/handler-legacy.server'));
    addNitroPlugin(moduleDirResolver.resolve('./runtime/plugins/update-route-name-legacy.server'));
  }

  addTunnelPlugin(serverApi);

  addNitroPlugin(moduleDirResolver.resolve('./runtime/plugins/bugtrack.server'));

  // Preps the middleware instrumentation module.
  addMiddlewareImports();
  addStorageInstrumentation(nuxt, !isNitroV3);
  addDatabaseInstrumentation(nuxt.options.nitro, !isNitroV3, moduleOptions);
  addRuntimeInjectionTraceDep(nuxt, isNitroV3);

  nuxt.hooks.hook('nitro:init', nitro => {
    if (nuxt.options?._prepare) {
      return;
    }

    addMiddlewareInstrumentation(nitro, isNitroV3);

    if (isNitroV3) {
      addCacheStorageInstrumentation(nitro);
    }

    if (!serverConfigFile) {
      return;
    }

    if (deprecatedInjectMode) {
      setupDeprecatedInjectMode(nitro, deprecatedInjectMode, isNitroV3, serverConfigFile, moduleOptions);
      return;
    }

    addServerConfigShimWithWarning(nitro);

    if (moduleOptions.debug) {
      consoleSandbox(() => {
        console.log(
          `[BugTrack] Bundled \`${serverConfigFile}\` into the Nitro server build. The SDK initializes itself at server startup — no \`node --import\` preload needed.`,
        );
      });
    }
  });
}

function setupDeprecatedInjectMode(
  nitro: Nitro,
  injectMode: 'top-level-import' | 'experimental_dynamic-import',
  isNitroV3: boolean,
  serverConfigFile: string,
  moduleOptions: NitroModuleOptions,
): void {
  consoleSandbox(() => {
    console.warn(
      `[BugTrack] \`autoInjectServerBugTrack: '${injectMode}'\` is deprecated and will be removed in a future major version. The BugTrack server config is bundled into the Nitro server build by default now. Remove the option to use the default behavior.`,
    );
  });

  if (injectMode === 'top-level-import') {
    // Nitro 3 (in Nuxt 5) is not bundled in dev mode, so there is no build to emit into.
    if (!(isNitroV3 && nitro.options.dev)) {
      addServerConfigToBuild(moduleOptions, nitro, serverConfigFile);
    }
    addBugTrackTopImport(moduleOptions, nitro);
  }

  if (injectMode === 'experimental_dynamic-import') {
    addDynamicImportEntryFileWrapper(nitro, serverConfigFile, moduleOptions);

    if (moduleOptions.debug) {
      consoleSandbox(() => {
        console.log(
          '[BugTrack] Wrapping the server entry file with a dynamic `import()`, so BugTrack can be preloaded before the server initializes.',
        );
      });
    }
  }
}

/**
 * Adds the plugin that sets the managed tunnel's base path. The Cloudflare setup has no server config file, so it skips
 * `setupNitroServer` and adds this on its own.
 */
export function addTunnelPlugin(serverApi: ServerApi): void {
  if (serverApi === 'nuxt') {
    return;
  }

  const moduleDirResolver = createResolver(import.meta.url);
  addNitroPlugin(
    moduleDirResolver.resolve(
      serverApi === 'nitro3' ? './runtime/plugins/tunnel.server' : './runtime/plugins/tunnel-legacy.server',
    ),
  );
}
