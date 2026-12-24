const btnStartSpan = document.getElementById('btnStartSpan');
const btnEndSpan = document.getElementById('btnEndSpan');
const btnStartNestedSpan = document.getElementById('btnStartNestedSpan');
const btnEndNestedSpan = document.getElementById('btnEndNestedSpan');

window.withNestedSpans = callback => {
  window.BugTrack.startSpan({ name: 'test-root-span' }, rootSpan => {
    window.traceId = rootSpan.spanContext().traceId;

    window.BugTrack.startSpan({ name: 'test-span' }, _span => {
      window.BugTrack.startSpan({ name: 'test-nested-span' }, _nestedSpan => {
        callback();
      });
    });
  });
};
