function createBugTrackSDK(options) {
  const config = options || {};

  return {
    release: {
      create: async () => ({}),
      finalize: async () => {},
      'set-commits': async () => {},
      deploy: async () => {},
      'propose-version': async () => ({ version: process.env.BUGTRACK_RELEASE || '0.0.0' }),
    },
    sourcemap: {
      upload: async () => ({ filesUploaded: 0 }),
      inject: async () => {},
    },
    run: async () => ({ config: { url: config.url } }),
  };
}

export { createBugTrackSDK };
export default createBugTrackSDK;
