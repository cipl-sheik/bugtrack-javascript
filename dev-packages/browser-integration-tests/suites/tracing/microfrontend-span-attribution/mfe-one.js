import * as BugTrack from '@bugtrack/browser';

export function mount() {
  BugTrack.withScope(scope => {
    scope.setTag('mfe.name', 'mfe-one');
    fetch('http://bugtrack-test-site.example/api/todos/2');
  });
}
