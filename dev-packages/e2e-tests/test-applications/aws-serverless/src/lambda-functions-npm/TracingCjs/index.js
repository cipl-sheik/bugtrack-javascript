const http = require('http');
const BugTrack = require('@bugtrack/aws-serverless');

exports.handler = async () => {
  await new Promise(resolve => {
    const req = http.request(
      {
        host: 'example.com',
      },
      res => {
        res.on('data', d => {
          process.stdout.write(d);
        });

        res.on('end', () => {
          resolve();
        });
      },
    );
    req.end();
  });

  BugTrack.startSpan({ name: 'manual-span', op: 'manual' }, () => {});
};
