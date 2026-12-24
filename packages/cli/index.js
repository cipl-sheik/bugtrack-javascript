'use strict';

function createBugTrackSDK(options) {
  const config = options || {};

  return {
    release: {
      create: async function () {
        return {};
      },
      finalize: async function () {},
      'set-commits': async function () {},
      deploy: async function () {},
      'propose-version': async function () {
        return { version: process.env.BUGTRACK_RELEASE || '0.0.0' };
      },
    },
    sourcemap: {
      upload: async function () {
        return { filesUploaded: 0 };
      },
      inject: async function () {},
    },
    run: async function () {
      return { config: { url: config.url } };
    },
  };
}

createBugTrackSDK.createBugTrackSDK = createBugTrackSDK;
createBugTrackSDK.default = createBugTrackSDK;

module.exports = createBugTrackSDK;
