const rootSpan1 = BugTrack.startInactiveSpan({ name: 'rootSpan1' });
rootSpan1.end();

const rootSpan2 = BugTrack.startInactiveSpan({ name: 'rootSpan2' });
rootSpan2.end();

BugTrack.startSpan(
  {
    name: 'rootSpan3',
    links: [
      { context: rootSpan1.spanContext() },
      { context: rootSpan2.spanContext(), attributes: { 'bugtrack.link.type': 'previous_trace' } },
    ],
  },
  async () => {
    BugTrack.startSpan({ name: 'childSpan3.1' }, async childSpan1 => {
      childSpan1.end();
    });
  },
);
