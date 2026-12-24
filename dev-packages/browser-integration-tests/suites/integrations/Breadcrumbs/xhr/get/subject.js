const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://bugtrack-test.io/foo');
xhr.send();

xhr.addEventListener('readystatechange', function () {
  if (xhr.readyState === 4) {
    BugTrack.captureException('test error');
  }
});
