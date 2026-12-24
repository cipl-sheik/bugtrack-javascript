const http = require('http');
const BugTrack = require('@bugtrack/node');
const { createProxy } = require('proxy');

const proxy = createProxy(http.createServer());
proxy.listen(0, () => {
  const proxyPort = proxy.address().port;

  BugTrack.init({
    dsn: process.env.BUGTRACK_DSN,
    transportOptions: {
      proxy: `http://localhost:${proxyPort}`,
    },
  });

  BugTrack.captureMessage('Hello, via proxy!');
});
