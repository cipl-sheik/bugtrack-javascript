fetch('http://bugtrack-test-site-fetch.example/', {
  headers: {
    foo: 'fetch',
  },
});

const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://bugtrack-test-site-xhr.example/');
xhr.setRequestHeader('foo', 'xhr');
xhr.send();
