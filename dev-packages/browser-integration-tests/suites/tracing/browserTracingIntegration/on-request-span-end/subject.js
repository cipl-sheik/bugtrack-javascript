fetch('http://bugtrack-test.io/fetch', {
  headers: {
    foo: 'fetch',
  },
});

const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://bugtrack-test.io/xhr');
xhr.setRequestHeader('foo', 'xhr');
xhr.send();
