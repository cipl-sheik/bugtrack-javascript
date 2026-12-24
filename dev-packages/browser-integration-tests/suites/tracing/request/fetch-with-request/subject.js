const request = new Request('http://bugtrack-test-site.example/api/test/', {
  headers: { foo: '11' },
});

fetch(request, {
  headers: { bar: '22' },
});
