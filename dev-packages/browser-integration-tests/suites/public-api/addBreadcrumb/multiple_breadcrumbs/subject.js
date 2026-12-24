BugTrack.addBreadcrumb({
  category: 'foo',
  message: 'bar',
  level: 'baz',
});

BugTrack.addBreadcrumb({
  category: 'qux',
});

BugTrack.captureMessage('test_multi_breadcrumbs');
