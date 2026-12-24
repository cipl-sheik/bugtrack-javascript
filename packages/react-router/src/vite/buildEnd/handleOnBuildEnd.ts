import { rm } from 'node:fs/promises';
import * as path from 'node:path';
import type { Config } from '@react-router/dev/config';
import { createBugTrackSDK, globFiles } from '@bugtrack/bundler-plugins/core';
import { resolveSourceMapsFeatures } from '@bugtrack/core';
import type { BugTrackVitePluginOptions } from '@bugtrack/bundler-plugins/vite';
import { SDK_ENABLED_SOURCE_MAPS_KEY } from '../makeEnableSourceMapsPlugin';
import type { BugTrackReactRouterBuildOptions } from '../types';

type BuildEndHook = NonNullable<Config['buildEnd']>;
type BugTrackOptions = NonNullable<Parameters<typeof createBugTrackSDK>[0]>;

/**
 * The CLI accepts `headers` since 0.44.0, but its bundled type declarations do not list the
 * option yet.
 * TODO: Drop once `BugTrackOptions` in the `bugtrack` package declares `headers`: https://github.com/bugtrack/cli/pull/1500
 */
type BugTrackOptionsWithHeaders = BugTrackOptions & { headers?: Record<string, string> };

function getBugTrackConfig(viteConfig: unknown): BugTrackReactRouterBuildOptions {
  if (!viteConfig || typeof viteConfig !== 'object' || !('bugtrackConfig' in viteConfig)) {
    console.error('[BugTrack] bugtrackConfig not found - it needs to be passed to vite.config.ts');
  }

  return (viteConfig as { bugtrackConfig: BugTrackReactRouterBuildOptions }).bugtrackConfig;
}

/** Glob patterns need forward slashes, but React Router resolves `buildDirectory` with the platform separator. */
function toGlobPath(directory: string): string {
  return directory.split(path.sep).join('/');
}

/**
 * A build end hook that handles BugTrack release creation and source map uploads.
 * It creates a new BugTrack release if configured, uploads source maps to BugTrack,
 * and optionally deletes the source map files after upload.
 */
export const bugtrackOnBuildEnd: BuildEndHook = async ({ reactRouterConfig, viteConfig }) => {
  const bugtrackConfig = getBugTrackConfig(viteConfig);

  const {
    authToken,
    headers,
    org,
    project,
    release,
    bugtrackUrl,
    // oxlint-disable-next-line typescript/no-deprecated
    sourcemaps = { disable: false },
    debug = false,
  }: Omit<BugTrackReactRouterBuildOptions, 'sourcemaps'> &
    // Pick 'sourcemaps' from Vite plugin options as the types allow more (e.g. Promise values for `deleteFilesAfterUpload`)
    Pick<BugTrackVitePluginOptions, 'sourcemaps'> = {
    ...bugtrackConfig,
    sourcemaps: {
      ...bugtrackConfig.sourcemaps,
    },
    release: {
      ...bugtrackConfig.release,
    },
  };

  const bugtrackOptions: BugTrackOptionsWithHeaders = {
    token: authToken,
    org,
    url: bugtrackUrl,
    project: Array.isArray(project) ? undefined : project,
    headers,
  };

  const bugtrack = createBugTrackSDK(bugtrackOptions);

  if (release?.name && release.create !== false) {
    try {
      // The release API requires a project, and the one given to the SDK does not reach this call.
      await bugtrack.release.create({
        orgVersion: release.name,
        project: Array.isArray(project) ? project.join(',') : project,
      });
    } catch (error) {
      console.error('[BugTrack] Could not create release', error);
    }
  }

  const { injectDebugIds, upload } = resolveSourceMapsFeatures(sourcemaps);

  if (injectDebugIds && viteConfig.build.sourcemap !== false) {
    // inject debugIds
    try {
      await bugtrack.sourcemap.inject({ directory: reactRouterConfig.buildDirectory });
    } catch (error) {
      console.error('[BugTrack] Could not inject debug ids', error);
    }

    if (upload) {
      // upload sourcemaps
      try {
        const uploadClients = Array.isArray(project)
          ? project.map(project => createBugTrackSDK({ ...bugtrackOptions, project }))
          : [bugtrack];

        for (const client of uploadClients) {
          await client.sourcemap.upload({
            directory: reactRouterConfig.buildDirectory,
            release: release?.name || 'undefined',
          });
        }
      } catch (error) {
        console.error('[BugTrack] Could not upload sourcemaps', error);
      }
    }
  }

  const deleteOption = sourcemaps?.delete;

  // Without `sourcemaps.delete: true`, source maps are only cleaned up when BugTrack uploads them.
  // Deleting them after skipping the upload would leave the user with neither, breaking a manual upload.
  if (deleteOption !== true && !upload) {
    return;
  }

  // oxlint-disable-next-line typescript/no-deprecated
  const userFilesToDeleteAfterUpload = await sourcemaps?.filesToDeleteAfterUpload;
  const defaultFilesToDelete = [`${toGlobPath(reactRouterConfig.buildDirectory)}/**/*.map`];
  let updatedFilesToDeleteAfterUpload: string | string[] | undefined;

  if (deleteOption === true) {
    updatedFilesToDeleteAfterUpload = [...defaultFilesToDelete, ...[userFilesToDeleteAfterUpload ?? []].flat()];
  } else if (deleteOption === false) {
    updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
  } else if (typeof userFilesToDeleteAfterUpload !== 'undefined') {
    updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
  } else if ((viteConfig as Record<string, unknown>)[SDK_ENABLED_SOURCE_MAPS_KEY] === true) {
    updatedFilesToDeleteAfterUpload = defaultFilesToDelete;
    debug &&
      console.info(`[BugTrack] Deleting the generated source maps after the upload: ${defaultFilesToDelete.join(', ')}`);
  }
  if (updatedFilesToDeleteAfterUpload) {
    try {
      const filePathsToDelete = await globFiles(updatedFilesToDeleteAfterUpload);
      if (debug) {
        filePathsToDelete.forEach(filePathToDelete => {
          console.info(`Deleting asset after upload: ${filePathToDelete}`);
        });
      }
      await Promise.all(
        filePathsToDelete.map(filePathToDelete =>
          rm(filePathToDelete, { force: true }).catch((e: unknown) => {
            // This is allowed to fail - we just don't do anything
            debug && console.debug(`An error occurred while attempting to delete asset: ${filePathToDelete}`, e);
          }),
        ),
      );
    } catch (error) {
      console.error('Error deleting files after sourcemap upload:', error);
    }
  }
};
