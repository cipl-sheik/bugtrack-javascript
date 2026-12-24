/* eslint-disable no-console */
const { createBugTrackSDK } = require('bugtrack');

const { deleteSourcemaps } = require('./deleteSourcemaps');

async function createRelease(argv, URL_PREFIX, BUILD_PATH) {
  const bugtrack = createBugTrackSDK({
    url: argv.url,
    org: argv.org,
    project: argv.project,
  });

  let release;

  if (!argv.release) {
    try {
      release = (await bugtrack.release['propose-version']()).version;
    } catch (error) {
      console.warn('[bugtrack] Failed to propose a release version.');
      console.warn('[bugtrack] You can specify a release version with `--release` flag.');
      console.warn('[bugtrack] For example: `bugtrack-upload-sourcemaps --release 1.0.0`');
      throw error;
    }
  } else {
    release = argv.release;
  }

  // The release API requires a project, and the one given to the SDK does not reach this call.
  const project = argv.project ?? process.env.BUGTRACK_PROJECT;
  if (!project) {
    throw new Error(
      '[bugtrack] A project is required to create a release. Pass `--project` or set `BUGTRACK_PROJECT` as environment variable.',
    );
  }
  await bugtrack.release.create({ orgVersion: release, project });

  try {
    await bugtrack.sourcemap.upload({
      directory: BUILD_PATH,
      release,
      urlPrefix: URL_PREFIX,
      noRewrite: argv.disableDebugIds,
    });
  } catch {
    console.warn('[bugtrack] Failed to upload sourcemaps.');
  }

  try {
    await bugtrack.release.finalize({ orgVersion: release });
  } catch {
    console.warn('[bugtrack] Failed to finalize release.');
  }

  if (argv.deleteAfterUpload) {
    try {
      deleteSourcemaps(BUILD_PATH);
    } catch (error) {
      console.warn(`[bugtrack] Failed to delete sourcemaps in build directory: ${BUILD_PATH}`);
      console.error(error);
    }
  }
}

module.exports = {
  createRelease,
};
