fetch('http://bugtrack-test-site.example/0').then(
  fetch('http://bugtrack-test-site.example/1').then(fetch('http://bugtrack-test-site.example/2')),
);
