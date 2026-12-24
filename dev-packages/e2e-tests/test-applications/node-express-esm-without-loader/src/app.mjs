import './instrument.mjs';

// Below other imports
import * as BugTrack from '@bugtrack/node';
import express from 'express';

const app = express();
const port = 3030;

app.get('/test-params/:param', function (req, res) {
  const { param } = req.params;
  BugTrack.setTag(`param-${param}`, 'yes');
  BugTrack.captureException(new Error(`Error for param ${param}`));

  setTimeout(() => {
    res.status(200).end();
  }, 100);
});

app.get('/test-error', function (req, res) {
  BugTrack.captureException(new Error('This is an error'));
  setTimeout(() => {
    BugTrack.flush(2000).then(() => {
      res.status(200).end();
    });
  }, 100);
});

app.use(function onError(err, req, res, next) {
  // The error id is attached to `res.bugtrack` to be returned
  // and optionally displayed to the user for support.
  res.statusCode = 500;
  res.end(res.bugtrack + '\n');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
