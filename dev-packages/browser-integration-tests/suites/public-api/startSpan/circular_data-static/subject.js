const chicken = {};
const egg = { contains: chicken };
chicken.lays = egg;

BugTrack.startSpan({ name: 'circular_object_test_transaction', attributes: { chicken, count: 42 } }, () => {
  BugTrack.startSpan({ op: 'circular_object_test_span', attributes: { chicken, count: 42 } }, () => undefined);
});
