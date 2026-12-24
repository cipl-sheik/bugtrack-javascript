import * as BugTrack from '@bugtrack/node';
import { defineInstrumentation } from 'eve/instrumentation';

export default defineInstrumentation(
  BugTrack.eveInstrumentation({
    environment: 'qa',
    dsn: process.env.E2E_TEST_DSN,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
    ...(process.env.BUGTRACK_GENAI_CONTENT === 'off'
      ? { dataCollection: { genAI: { inputs: false, outputs: false } } }
      : {}),
  }),
);
