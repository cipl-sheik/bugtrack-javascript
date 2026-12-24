fetchPojo.addEventListener('click', () => {
  const fetchOptions = {
    headers: {
      'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
      baggage: 'bugtrack-release=4.2.0',
    },
  };

  // Make two fetch requests that reuse the same fetch object
  BugTrack.startSpan({ name: 'does-not-matter-1' }, () =>
    fetch('http://bugtrack-test-site.example/fetch-pojo', fetchOptions)
      .then(res => res.text())
      .then(() =>
        BugTrack.startSpan({ name: 'does-not-matter-2' }, () =>
          fetch('http://bugtrack-test-site.example/fetch-pojo', fetchOptions),
        ),
      ),
  );
});

fetchArray.addEventListener('click', () => {
  const fetchOptions = {
    headers: [
      ['bugtrack-trace', '12312012123120121231201212312012-1121201211212012-1'],
      ['baggage', 'bugtrack-release=4.2.0'],
    ],
  };

  // Make two fetch requests that reuse the same fetch object
  BugTrack.startSpan({ name: 'does-not-matter-1' }, () =>
    fetch('http://bugtrack-test-site.example/fetch-array', fetchOptions)
      .then(res => res.text())
      .then(() =>
        BugTrack.startSpan({ name: 'does-not-matter-2' }, () =>
          fetch('http://bugtrack-test-site.example/fetch-array', fetchOptions),
        ),
      ),
  );
});

fetchHeaders.addEventListener('click', () => {
  const fetchOptions = {
    headers: new Headers({
      'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
      baggage: 'bugtrack-release=4.2.0',
    }),
  };

  // Make two fetch requests that reuse the same fetch object
  BugTrack.startSpan({ name: 'does-not-matter-1' }, () =>
    fetch('http://bugtrack-test-site.example/fetch-headers', fetchOptions)
      .then(res => res.text())
      .then(() =>
        BugTrack.startSpan({ name: 'does-not-matter-2' }, () =>
          fetch('http://bugtrack-test-site.example/fetch-headers', fetchOptions),
        ),
      ),
  );
});
