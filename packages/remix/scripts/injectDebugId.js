/* eslint-disable no-console */
const { createBugTrackSDK } = require('bugtrack');

async function injectDebugId(buildPath) {
  try {
    await createBugTrackSDK().sourcemap.inject({ directory: buildPath });
  } catch (error) {
    console.warn('[bugtrack] Failed to inject debug ids.');
    console.error(error);
  }
}

module.exports = {
  injectDebugId,
};
