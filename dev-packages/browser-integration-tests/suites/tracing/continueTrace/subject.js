const TRACES = {
  sampled: {
    bugtrackTrace: '12345678901234567890123456789012-1234567890123456-1',
    baggage:
      'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.42',
  },
  unsampled: {
    bugtrackTrace: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1111111111111111-0',
    baggage: undefined,
  },
  // No trailing sampling flag -> deferred sampling decision.
  deferred: {
    bugtrackTrace: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb-2222222222222222',
    baggage: undefined,
  },
  noTrace: {
    bugtrackTrace: undefined,
    baggage: undefined,
  },
};

function continueAndRun(variant) {
  const { bugtrackTrace, baggage } = TRACES[variant];
  BugTrack.continueTrace({ bugtrackTrace, baggage }, () => {
    // Keep the span callback synchronous: the browser ACS is stack-based, so an `await` here would pop
    // the continued span/scope before `fetch` and `captureException` run. Firing `fetch` without
    // awaiting still attaches the propagation headers (they are read synchronously at call time).
    BugTrack.startSpan({ op: 'ui.interaction.click', name: `continued-${variant}` }, () => {
      fetch('http://bugtrack-test-site.example');
      BugTrack.captureException(new Error(`continued-${variant}-error`));
    });
  });
}

for (const variant of ['sampled', 'unsampled', 'deferred', 'noTrace']) {
  document.getElementById(variant).addEventListener('click', () => continueAndRun(variant));
}
