'use client';

import * as BugTrack from '@bugtrack/nextjs';

export default function Page() {
  const handleClick = async () => {
    // Emit inside a span so `span_id` doesn't depend on whether the pageload span is still active.
    BugTrack.startSpan({ name: 'emit-metrics' }, () => {
      BugTrack.metrics.count('test.page.count', 1, {
        attributes: {
          page: '/metrics',
          'random.attribute': 'Apples',
        },
      });
      BugTrack.metrics.distribution('test.page.distribution', 100, {
        attributes: {
          page: '/metrics',
          'random.attribute': 'Manzanas',
        },
      });
      BugTrack.metrics.gauge('test.page.gauge', 200, {
        attributes: {
          page: '/metrics',
          'random.attribute': 'Mele',
        },
      });
    });
    await fetch('/metrics/route-handler');
  };

  return (
    <div>
      <h1>Metrics page</h1>
      <button onClick={handleClick}>Emit</button>
    </div>
  );
}
