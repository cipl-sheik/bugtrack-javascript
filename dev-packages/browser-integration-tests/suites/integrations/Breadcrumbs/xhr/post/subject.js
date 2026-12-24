const xhr = new XMLHttpRequest();

xhr.open('POST', 'http://bugtrack-test.io/foo');
xhr.setRequestHeader('Accept', 'application/json');
xhr.setRequestHeader('Content-Type', 'application/json');
xhr.send('{"my":"body"}');

xhr.addEventListener('readystatechange', function () {
  if (xhr.readyState === 4) {
    BugTrack.captureException('test error');
  }
});
