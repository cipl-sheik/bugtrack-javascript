const BugTrack = require('@bugtrack/aws-serverless');
const http = require('http');

exports.handler = async (event, context) => {
  await BugTrack.startSpan({ name: 'manual-span', op: 'test' }, async () => {
    await new Promise(resolve => {
      http.get('http://example.com', res => {
        res.on('data', d => {
          process.stdout.write(d);
        });

        res.on('end', () => {
          resolve();
        });
      });
    });
  });
};
