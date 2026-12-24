const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://bugtrack-test-site.example/1');
xhr.setRequestHeader('X-Test-Header', 'existing-header');
xhr.setRequestHeader('bugtrack-trace', '123-abc-1');
xhr.setRequestHeader('baggage', ' bugtrack-release=1.1.1,  bugtrack-trace_id=123');
xhr.setRequestHeader('traceparent', '00-123-abc-01');

xhr.send();
