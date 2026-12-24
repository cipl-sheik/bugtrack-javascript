import { type InternalGlobal, stringifyForCodeInjection } from '@bugtrack/core';
import MagicString from 'magic-string';
import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
import { getHooksFileName, makeEntryFileMatcher } from './svelteConfig';

export type GlobalBugTrackValues = {
  __bugtrack_sveltekit_output_dir?: string;
  /** The release `bugtrackHandle` adds to the pages it renders */
  __bugtrack_sveltekit_release?: string;
  BUGTRACK_RELEASE?: { id?: string };
  /** The JSON of the cron jobs in `vercel.json`, read by `vercelCronsIntegration` */
  _bugtrackVercelCronsConfig?: string;
};

/**
 * Extend the `global` type with custom properties that are
 * injected by the SvelteKit SDK at build time.
 * @see packages/sveltekit/src/vite/sourcemaps.ts
 */
export type GlobalWithBugTrackValues = InternalGlobal & GlobalBugTrackValues;

export const VIRTUAL_GLOBAL_VALUES_FILE = '\0bugtrack-inject-global-values-file';

/**
 * @returns code that injects @param globalBugTrackValues into the global object.
 */
export function getGlobalValueInjectionCode(globalBugTrackValues: GlobalBugTrackValues): string {
  if (Object.keys(globalBugTrackValues).length === 0) {
    return '';
  }

  const injectedValuesCode = Object.entries(globalBugTrackValues)
    .map(([key, value]) => `globalThis["${key}"] = ${stringifyForCodeInjection(value)};`)
    .join('\n');

  return `${injectedValuesCode}\n`;
}

type GlobalValuesInjectionOptions = {
  getKitConfig: () => Promise<ResolvedKitConfig>;
  getAdapterOutputDir?: () => Promise<string>;
  vercelCronsJson?: string;
  debug?: boolean;
};

/**
 * Injects SvelteKit app configuration values into the server's global object
 * so that the SDK can pick up the information at runtime.
 */
export function makeGlobalValuesInjectionPlugin(options: GlobalValuesInjectionOptions): Plugin {
  const { getKitConfig, getAdapterOutputDir, vercelCronsJson, debug = false } = options;

  // The SvelteKit config is only available once Vite has resolved its plugins, so we compute
  // the injected values lazily (but only once) instead of at plugin creation time.
  let injectionValuesPromise:
    | Promise<{ globalBugTrackValues: GlobalBugTrackValues; isServerEntryFile: (id: string) => boolean }>
    | undefined;

  const getInjectionValues = (): Promise<{
    globalBugTrackValues: GlobalBugTrackValues;
    isServerEntryFile: (id: string) => boolean;
  }> =>
    (injectionValuesPromise ??= (async () => {
      const kitConfig = await getKitConfig();

      const serverHooksFile = getHooksFileName(kitConfig, 'server');

      const globalBugTrackValues: GlobalBugTrackValues = {
        ...(getAdapterOutputDir && { __bugtrack_sveltekit_output_dir: await getAdapterOutputDir() }),
        ...(vercelCronsJson && { _bugtrackVercelCronsConfig: vercelCronsJson }),
      };

      if (debug) {
        console.log('[BugTrack SvelteKit] Global values:', globalBugTrackValues);
      }

      return {
        globalBugTrackValues,
        isServerEntryFile: makeEntryFileMatcher(kitConfig, [serverHooksFile, 'src/instrumentation.server']),
      };
    })());

  return {
    name: 'bugtrack-sveltekit-global-values-injection-plugin',

    // Eagerly, not on the first `transform`: see the note on the adapter output dir in
    // `bugtrackSvelteKit()`. Awaited so a failure surfaces as a config error, not a stray rejection.
    configResolved: async () => {
      await getInjectionValues();
    },

    resolveId: (id, _importer, _ref) => {
      if (id === VIRTUAL_GLOBAL_VALUES_FILE) {
        return {
          id: VIRTUAL_GLOBAL_VALUES_FILE,
          external: false,
          moduleSideEffects: true,
        };
      }
      return null;
    },

    load: async id => {
      if (id === VIRTUAL_GLOBAL_VALUES_FILE) {
        const { globalBugTrackValues } = await getInjectionValues();
        return {
          code: getGlobalValueInjectionCode(globalBugTrackValues),
        };
      }
      return null;
    },

    transform: async (code, id) => {
      const { isServerEntryFile } = await getInjectionValues();

      if (isServerEntryFile(id)) {
        if (debug) {
          console.log('[Global Values Plugin] Injecting global values into', id);
        }
        const ms = new MagicString(code);
        ms.append(`\n; import "${VIRTUAL_GLOBAL_VALUES_FILE}";\n`);
        return {
          code: ms.toString(),
          map: ms.generateMap({ hires: true }),
        };
      }

      return null;
    },
  };
}
