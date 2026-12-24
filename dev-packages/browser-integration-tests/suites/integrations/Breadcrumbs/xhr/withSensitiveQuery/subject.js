const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://bugtrack-test.io/foo?token=sensitive-token-value&page=1');
xhr.send();

xhr.addEventListener('readystatechange', function () {
  if (xhr.readyState === 4) {
    BugTrack.captureException('test error');
  }
});
