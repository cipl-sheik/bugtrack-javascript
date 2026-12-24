# @ciplnew/bugtracking

BugTrack Node.js SDK.

## Install

```bash
npm install @ciplnew/bugtracking
```

## Setup

```env
BUGTRACK_ENABLED=true
BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
BUGTRACK_KEY=your-project-token
BUGTRACK_ENVIRONMENT=production
```

```js
const bugtrack = require('@ciplnew/bugtracking');

bugtrack.init({
  enabled: true,
  url: process.env.BUGTRACK_URL,
  key: process.env.BUGTRACK_KEY,
  environment: process.env.BUGTRACK_ENVIRONMENT || 'production',
});

bugtrack.captureProcessErrors();
```

You can also initialize with a DSN:

```js
bugtrack.init({
  dsn: process.env.BUGTRACK_DSN,
  environment: 'production',
});
```

## Express

```js
const express = require('express');
const bugtrack = require('@ciplnew/bugtracking');

bugtrack.init({
  enabled: true,
  url: process.env.BUGTRACK_URL,
  key: process.env.BUGTRACK_KEY,
});

const app = express();
app.use(bugtrack.requestHandler());

// routes

app.use(bugtrack.errorHandler());
```

`requestHandler()` reports HTTP error responses such as 401, 403, 404, and other 400–599 statuses, including responses that are returned without throwing.

## Manual report

```js
await bugtrack.report(error);
```
