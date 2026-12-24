// This worker manually replicates what BugTrack.registerWebWorker() does
// (In real code with a bundler, you'd import and call BugTrack.registerWebWorker({ self }))

self._bugtrackDebugIds = {
  'Error at http://bugtrack-test.io/worker.js': 'worker-debug-id-789',
};

// Send debug IDs
self.postMessage({
  _bugtrackMessage: true,
  _bugtrackDebugIds: self._bugtrackDebugIds,
});

// Set up unhandledrejection handler (same as registerWebWorker)
self.addEventListener('unhandledrejection', event => {
  self.postMessage({
    _bugtrackMessage: true,
    _bugtrackWorkerError: {
      reason: event.reason,
      filename: self.location.href,
    },
  });
});

self.addEventListener('message', event => {
  if (event.data.type === 'throw-error') {
    throw new Error('Worker error for testing');
  }

  if (event.data.type === 'throw-rejection') {
    // Create an unhandled rejection
    Promise.reject(new Error('Worker unhandled rejection'));
  }
});
