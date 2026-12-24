import * as BugTrack from '@bugtrack/browser';

export function mount() {
  BugTrack.withScope(scope => {
    scope.setTag('mfe.name', 'mfe-header');
    fetch('http://bugtrack-test-site.example/api/todos/1');
  });
}
